import { db } from "@/lib/db";
import { createTransaction, type TransactionType } from "@/lib/transactions";

export type RecurringFrequency = "DAILY" | "WEEKLY" | "MONTHLY" | "YEARLY";

/**
 * Tính ngày lần chạy kế tiếp dựa trên chu kỳ.
 */
export function advanceDate(current: Date, frequency: RecurringFrequency): Date {
  const d = new Date(current);
  switch (frequency) {
    case "DAILY":
      d.setDate(d.getDate() + 1);
      break;
    case "WEEKLY":
      d.setDate(d.getDate() + 7);
      break;
    case "MONTHLY":
      d.setMonth(d.getMonth() + 1);
      break;
    case "YEARLY":
      d.setFullYear(d.getFullYear() + 1);
      break;
  }
  return d;
}

export type CreateRecurringInput = {
  userId: string;
  walletId: string;
  categoryId?: string | null;
  type: TransactionType;
  amount: number;
  frequency: RecurringFrequency;
  nextRunDate?: Date;
};

export async function getRecurrings(userId: string) {
  const items = await db.recurringTransaction.findMany({
    where: { userId, deletedAt: null },
    include: {
      wallet: { select: { id: true, name: true } },
      category: { select: { id: true, name: true, icon: true, color: true } },
    },
    orderBy: { isActive: "desc" },
  });
  return items.map((r) => ({ ...r, amount: Number(r.amount) }));
}

export async function createRecurring(input: CreateRecurringInput) {
  const amount = input.amount;
  if (!amount || amount <= 0) throw new Error("Số tiền phải lớn hơn 0.");
  if (input.type === "TRANSFER")
    throw new Error("Giao dịch định kỳ chỉ hỗ trợ thu hoặc chi.");

  const wallet = await db.wallet.findFirst({
    where: { id: input.walletId, userId: input.userId, deletedAt: null },
  });
  if (!wallet) throw new Error("Ví không tồn tại.");

  return db.recurringTransaction.create({
    data: {
      userId: input.userId,
      walletId: input.walletId,
      categoryId: input.categoryId ?? null,
      type: input.type,
      amount,
      frequency: input.frequency,
      nextRunDate: input.nextRunDate ?? new Date(),
    },
  });
}

export async function updateRecurring(
  id: string,
  userId: string,
  input: Partial<CreateRecurringInput>
) {
  const existing = await db.recurringTransaction.findFirst({
    where: { id, userId, deletedAt: null },
  });
  if (!existing) throw new Error("Giao dịch định kỳ không tồn tại.");

  if (input.amount !== undefined && (!input.amount || input.amount <= 0))
    throw new Error("Số tiền phải lớn hơn 0.");

  await db.recurringTransaction.updateMany({
    where: { id, userId, deletedAt: null },
    data: {
      walletId: input.walletId ?? existing.walletId,
      categoryId:
        input.categoryId !== undefined
          ? (input.categoryId ?? null)
          : existing.categoryId,
      type: input.type ?? existing.type,
      amount: input.amount ?? existing.amount,
      frequency: input.frequency ?? existing.frequency,
      nextRunDate: input.nextRunDate ?? existing.nextRunDate,
    },
  });
  return true;
}

export async function deleteRecurring(id: string, userId: string) {
  await db.recurringTransaction.updateMany({
    where: { id, userId },
    data: { deletedAt: new Date() },
  });
  return true;
}

export async function setRecurringActive(
  id: string,
  userId: string,
  isActive: boolean
) {
  await db.recurringTransaction.updateMany({
    where: { id, userId, deletedAt: null },
    data: { isActive },
  });
  return true;
}

/**
 * Xử lý các giao dịch định kỳ đến hạn: tạo transaction thật và dời nextRunDate.
 * Trả về số giao dịch đã sinh.
 */
export async function processDueRecurrings(userId: string): Promise<number> {
  const now = new Date();
  const due = await db.recurringTransaction.findMany({
    where: {
      userId,
      deletedAt: null,
      isActive: true,
      nextRunDate: { lte: now },
    },
  });

  let created = 0;
  for (const r of due) {
    try {
      await createTransaction({
        userId,
        type: r.type as TransactionType,
        amount: Number(r.amount),
        walletId: r.walletId,
        categoryId: r.categoryId,
        date: r.nextRunDate,
        note: undefined,
      });
      // Dời sang kỳ kế tiếp (chỉ 1 lần mỗi lần gọi để tránh sinh hàng loạt)
      await db.recurringTransaction.updateMany({
        where: { id: r.id },
        data: { nextRunDate: advanceDate(r.nextRunDate, r.frequency) },
      });
      created++;
    } catch (e) {
      // Ví đã khoá sổ hoặc lỗi khác => tạm dừng recurring để không lặp lại lỗi
      await db.recurringTransaction.updateMany({
        where: { id: r.id },
        data: { isActive: false },
      });
      console.error(`Recurring ${r.id} failed:`, (e as Error).message);
    }
  }
  return created;
}
