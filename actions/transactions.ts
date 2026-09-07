"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { createTransaction, deleteTransaction, updateTransaction } from "@/lib/transactions";
import { parseQuickInput } from "@/lib/parser";

export async function createTransactionAction(
  prevState: unknown,
  formData: FormData
) {
  const user = await requireUser();

  const type = (formData.get("type") as "INCOME" | "EXPENSE") || "EXPENSE";
  const walletId = (formData.get("walletId") as string) || "";
  const inputText = (formData.get("input") as string) || "";
  const explicitAmount = (formData.get("amount") as string) || "";
  const categoryId = (formData.get("categoryId") as string) || null;
  const date = (formData.get("date") as string) || "";
  const noteValue = (formData.get("note") as string) || "";

  const parsed = parseQuickInput(inputText);

  // Ưu tiên số tiền nhập riêng (biểu mẫu đầy đủ), nếu không thì dùng parser
  let amount = NaN;
  let note = noteValue.trim();

  if (explicitAmount) {
    amount = Number(explicitAmount.replace(/\./g, ""));
  } else if (parsed.amount) {
    amount = parsed.amount;
    if (!note && parsed.note) note = parsed.note;
  }

  if (!amount || amount <= 0) {
    return {
      error:
        "Không nhận diện được số tiền. Thử lại với định dạng như: 35k ca phe.",
    };
  }

  // Gợi ý danh mục nếu chưa chọn (dùng parser)
  let finalCategoryId = categoryId;
  if (!finalCategoryId && parsed.suggestedCategory) {
    const suggested = await db.category.findFirst({
      where: {
        userId: user.id,
        type,
        name: parsed.suggestedCategory,
        deletedAt: null,
      },
    });
    finalCategoryId = suggested?.id ?? null;
  }

  try {
    await createTransaction({
      userId: user.id,
      type,
      amount,
      walletId,
      categoryId: finalCategoryId,
      note: note || undefined,
      date: date ? new Date(date) : new Date(),
    });
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Có lỗi khi lưu giao dịch.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  return { success: true };
}

export async function createTransferAction(
  prevState: unknown,
  formData: FormData
) {
  const user = await requireUser();

  const walletId = (formData.get("walletId") as string) || "";
  const toWalletId = (formData.get("toWalletId") as string) || "";
  const amount = Number(formData.get("amount")) || 0;
  const fee = Number(formData.get("fee")) || 0;
  const date = (formData.get("date") as string) || "";

  if (!amount || amount <= 0)
    return { error: "Số tiền phải lớn hơn 0." };
  if (!toWalletId || toWalletId === walletId)
    return { error: "Ví nguồn và đích phải khác nhau." };

  try {
    await createTransaction({
      userId: user.id,
      type: "TRANSFER",
      amount,
      walletId,
      toWalletId,
      fee,
      date: date ? new Date(date) : new Date(),
    });
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Có lỗi khi chuyển tiền.",
    };
  }

  revalidatePath("/wallets");
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  return { success: true };
}

export async function updateTransactionAction(
  prevState: unknown,
  formData: FormData
) {
  const user = await requireUser();
  const id = (formData.get("id") as string) || "";
  if (!id) return { error: "Thiếu ID giao dịch." };

  const type = (formData.get("type") as "INCOME" | "EXPENSE") || "EXPENSE";
  const walletId = (formData.get("walletId") as string) || "";
  const amountRaw = (formData.get("amount") as string) || "";
  const categoryId = (formData.get("categoryId") as string) || null;
  const date = (formData.get("date") as string) || "";
  const note = (formData.get("note") as string) || "";

  const amount = Number(amountRaw.replace(/\./g, ""));

  try {
    await updateTransaction(id, user.id, {
      type,
      amount,
      walletId,
      categoryId,
      date: date ? new Date(date) : undefined,
      note: note.trim() || undefined,
    });
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Có lỗi khi sửa giao dịch.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/wallets");
  return { success: true };
}

export async function deleteTransactionAction(
  prevState: unknown,
  formData: FormData
) {
  const user = await requireUser();
  const id = (formData.get("id") as string) || "";
  if (!id) return { error: "Thiếu ID giao dịch." };

  try {
    await deleteTransaction(id, user.id);
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Có lỗi khi xóa giao dịch.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  return { success: true };
}