import { db } from "@/lib/db";

export type TransactionType = "INCOME" | "EXPENSE" | "TRANSFER";

export type CreateTransactionInput = {
  userId: string;
  type: TransactionType;
  amount: number;
  walletId: string;
  categoryId?: string | null;
  date?: Date;
  note?: string;
  toWalletId?: string | null;
  amountIn?: number | null;
  exchangeRate?: number | null;
  fee?: number;
};

/**
 * Tính hiệu ứng thay đổi số dư:
 * - ASSET wallet: balance là tài sản đang có (tăng với INCOME/TRANSFER vào, giảm với EXPENSE/TRANSFER ra)
 * - LIABILITY wallet (thẻ tín dụng): balance là dư nợ (tăng khi chi tiêu, giảm khi trả nợ)
 */
function applyDelta(isLiability: boolean, delta: number, decimalPlaces = 2) {
  const factor = isLiability ? -1 : 1;
  const value = Number(
    (delta * factor).toFixed(decimalPlaces)
  );
  return value;
}

function computeEffects(
  input: CreateTransactionInput,
  isSourceLiability: boolean,
  isTargetLiability: boolean
) {
  const amount = input.amount;
  const amountIn =
    input.type === "TRANSFER"
      ? input.amountIn ?? amount
      : amount;
  const fee = input.type === "TRANSFER" ? input.fee ?? 0 : 0;

  let sourceEffect = 0;
  let targetEffect = 0;

  if (input.type === "INCOME") {
    sourceEffect = applyDelta(isSourceLiability, amount);
  } else if (input.type === "EXPENSE") {
    sourceEffect = applyDelta(isSourceLiability, -amount);
  } else {
    // TRANSFER: ví nguồn giảm amount + phí
    sourceEffect = applyDelta(isSourceLiability, -(amount + fee));
    targetEffect = applyDelta(isTargetLiability, amountIn);
  }

  return {
    sourceEffect,
    targetEffect,
    amountIn,
    fee,
  };
}

function isLiability(wallet: { assetType: string }) {
  return wallet.assetType === "LIABILITY";
}

export async function createTransaction(input: CreateTransactionInput) {
  const amount = input.amount;
  if (!amount || amount <= 0) {
    throw new Error("Số tiền phải lớn hơn 0.");
  }

  return db.$transaction(async (tx) => {
    const wallet = await tx.wallet.findFirst({
      where: { id: input.walletId, userId: input.userId, deletedAt: null },
    });
    if (!wallet) throw new Error("Ví không tồn tại.");

    let toWallet = null;
    if (input.type === "TRANSFER") {
      toWallet = await tx.wallet.findFirst({
        where: {
          id: input.toWalletId!,
          userId: input.userId,
          deletedAt: null,
        },
      });
      if (!toWallet) throw new Error("Ví nhận không tồn tại.");
      if (toWallet.id === wallet.id)
        throw new Error("Không thể chuyển tiền vào cùng một ví.");
    }

    const isSourceLiability = isLiability(wallet);
    const isTargetLiability = toWallet ? isLiability(toWallet) : false;

    const { sourceEffect, targetEffect, amountIn, fee } =
      computeEffects(input, isSourceLiability, isTargetLiability);

    // Kiểm tra hạn mức thẻ tín dụng (BR-12)
    if (isSourceLiability && wallet.creditLimit !== null) {
      const newDebt = Number(wallet.balance) + sourceEffect;
      if (newDebt > Number(wallet.creditLimit)) {
        throw new Error("Giao dịch vượt quá hạn mức thẻ tín dụng.");
      }
    }

    // Cập nhật số dư ví nguồn
    const newSourceBalance = Number(wallet.balance) + sourceEffect;
    await tx.wallet.update({
      where: { id: wallet.id },
      data: { balance: newSourceBalance },
    });

    // Cập nhật số dư ví nhận (nếu chuyển khoản)
    if (toWallet) {
      const newTargetBalance = Number(toWallet.balance) + targetEffect;
      await tx.wallet.update({
        where: { id: toWallet.id },
        data: { balance: newTargetBalance },
      });
    }

    // Tạo giao dịch chính
    const transaction = await tx.transaction.create({
      data: {
        userId: input.userId,
        walletId: wallet.id,
        categoryId:
          input.type === "TRANSFER" ? null : (input.categoryId ?? null),
        type: input.type,
        amount,
        currency: wallet.currency,
        date: input.date ?? new Date(),
        note: input.note,
        toWalletId: input.type === "TRANSFER" ? toWallet?.id : null,
        amountIn: input.type === "TRANSFER" ? amountIn : null,
        exchangeRate:
          input.type === "TRANSFER" ? (input.exchangeRate ?? null) : null,
        fee,
      },
    });

    // Phí chuyển khoản => tách giao dịch EXPENSE riêng (BR-04)
    if (fee > 0) {
      let feeCategory = await tx.category.findFirst({
        where: {
          userId: input.userId,
          type: "EXPENSE",
          name: "Phí dịch vụ",
          deletedAt: null,
        },
      });
      if (!feeCategory) {
        feeCategory = await tx.category.create({
          data: {
            userId: input.userId,
            name: "Phí dịch vụ",
            type: "EXPENSE",
            icon: "🏦",
            color: "#64748b",
          },
        });
      }

      await tx.transaction.create({
        data: {
          userId: input.userId,
          walletId: wallet.id,
          categoryId: feeCategory.id,
          type: "EXPENSE",
          amount: fee,
          currency: wallet.currency,
          date: input.date ?? new Date(),
          note: `Phí chuyển khoản từ ${wallet.name}`,
          fee: 0,
        },
      });
    }

    return transaction;
  });
}

export async function deleteTransaction(id: string, userId: string) {
  return db.$transaction(async (tx) => {
    const transaction = await tx.transaction.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!transaction) throw new Error("Giao dịch không tồn tại.");

    // Đảo ngược hiệu ứng số dư
    const wallet = await tx.wallet.findFirst({
      where: { id: transaction.walletId, userId },
    });
    if (!wallet) throw new Error("Ví không tồn tại.");

    const isSourceLiability = isLiability(wallet);
    const isTransfer = transaction.type === "TRANSFER";
    const fee = isTransfer ? Number(transaction.fee) : 0;
    const sourceEffect = applyDelta(
      isSourceLiability,
      transaction.type === "INCOME"
        ? -Number(transaction.amount)
        : Number(transaction.amount) + (isTransfer ? fee : 0)
    );

    await tx.wallet.update({
      where: { id: wallet.id },
      data: { balance: Number(wallet.balance) + sourceEffect },
    });

    if (transaction.type === "TRANSFER" && transaction.toWalletId) {
      const toWallet = await tx.wallet.findFirst({
        where: { id: transaction.toWalletId, userId },
      });
      if (toWallet) {
        const amountIn = transaction.amountIn ?? transaction.amount;
        const targetEffect = applyDelta(
          isLiability(toWallet),
          -Number(amountIn)
        );
        await tx.wallet.update({
          where: { id: toWallet.id },
          data: { balance: Number(toWallet.balance) + targetEffect },
        });
      }
    }

    // Soft delete giao dịch chính (BR-11)
    await tx.transaction.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return transaction;
  });
}

export async function updateTransaction(
  id: string,
  userId: string,
  input: {
    type: "INCOME" | "EXPENSE";
    amount: number;
    walletId: string;
    categoryId?: string | null;
    date?: Date;
    note?: string;
  }
) {
  const amount = input.amount;
  if (!amount || amount <= 0) throw new Error("Số tiền phải lớn hơn 0.");

  return db.$transaction(async (tx) => {
    const transaction = await tx.transaction.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!transaction) throw new Error("Giao dịch không tồn tại.");
    if (transaction.type === "TRANSFER")
      throw new Error("Chuyển khoản không sửa tại biểu mẫu này.");

    const oldWallet = await tx.wallet.findFirst({
      where: { id: transaction.walletId, userId, deletedAt: null },
    });
    if (!oldWallet) throw new Error("Ví của giao dịch không tồn tại.");

    const newWallet = await tx.wallet.findFirst({
      where: { id: input.walletId, userId, deletedAt: null },
    });
    if (!newWallet) throw new Error("Ví không tồn tại.");

    // 1. Đảo ngược hiệu ứng cũ
    const oldSourceEffect = applyDelta(
      isLiability(oldWallet),
      transaction.type === "INCOME"
        ? Number(transaction.amount)
        : -Number(transaction.amount)
    );
    await tx.wallet.update({
      where: { id: oldWallet.id },
      data: { balance: Number(oldWallet.balance) - oldSourceEffect },
    });

    // 2. Áp dụng hiệu ứng mới (đọc lại số dư mới nhất đã undo)
    const currentBalance = (
      await tx.wallet.findUnique({ where: { id: newWallet.id } })
    )!.balance;
    const newSourceEffect = applyDelta(
      isLiability(newWallet),
      input.type === "INCOME" ? amount : -amount
    );

    if (
      isLiability(newWallet) &&
      input.type === "EXPENSE" &&
      newWallet.creditLimit !== null
    ) {
      const newDebt = Number(currentBalance) + newSourceEffect;
      if (newDebt > Number(newWallet.creditLimit)) {
        throw new Error("Giao dịch vượt quá hạn mức thẻ tín dụng.");
      }
    }

    await tx.wallet.update({
      where: { id: newWallet.id },
      data: { balance: Number(currentBalance) + newSourceEffect },
    });

    // 3. Cập nhật bản ghi
    await tx.transaction.update({
      where: { id },
      data: {
        type: input.type,
        amount,
        walletId: input.walletId,
        categoryId: input.categoryId ?? null,
        date: input.date ?? transaction.date,
        note: input.note ?? null,
        toWalletId: null,
        amountIn: null,
        exchangeRate: null,
        fee: 0,
      },
    });

    return transaction;
  });
}