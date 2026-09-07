"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function createBudget(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  const amount = Number(formData.get("amount")) || 0;
  const categoryId = (formData.get("categoryId") as string) || null;

  if (!amount || amount <= 0) return { error: "Hạn mức phải lớn hơn 0." };

  await db.budget.create({
    data: {
      userId: user.id,
      categoryId: categoryId || null,
      amount,
      month: new Date(),
    },
  });

  revalidatePath("/budgets");
  return { success: true };
}

export async function updateBudget(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  const id = (formData.get("id") as string) || "";
  const amount = Number(formData.get("amount")) || 0;
  const categoryId = (formData.get("categoryId") as string) || null;

  if (!amount || amount <= 0) return { error: "Hạn mức phải lớn hơn 0." };

  const budget = await db.budget.findFirst({
    where: { id, userId: user.id, deletedAt: null },
  });
  if (!budget) return { error: "Ngân sách không tồn tại." };

  await db.budget.updateMany({
    where: { id, userId: user.id, deletedAt: null },
    data: { amount, categoryId: categoryId || null },
  });

  revalidatePath("/budgets");
  return { success: true };
}

export async function deleteBudget(
  prevState: unknown,
  formData: FormData
): Promise<{ error?: string; success: boolean }> {
  const user = await requireUser();
  const id = (formData.get("id") as string) || "";
  await db.budget.updateMany({
    where: { id, userId: user.id },
    data: { deletedAt: new Date() },
  });

  revalidatePath("/budgets");
  return { success: true };
}