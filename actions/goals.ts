"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import {
  contributeToGoal,
  createGoal,
  deleteGoal,
  setGoalStatus,
  updateGoal,
} from "@/lib/goals";

function parseDate(value: string | null): Date | null | undefined {
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d.getTime()) ? undefined : d;
}

export async function createGoalAction(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  try {
    await createGoal({
      userId: user.id,
      name: (formData.get("name") as string) || "",
      targetAmount: Number(formData.get("targetAmount")) || 0,
      deadline: parseDate(formData.get("deadline") as string),
    });
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/goals");
  return { success: true };
}

export async function updateGoalAction(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  const id = (formData.get("id") as string) || "";
  try {
    await updateGoal(id, user.id, {
      name: (formData.get("name") as string) || undefined,
      targetAmount: Number(formData.get("targetAmount")) || undefined,
      deadline: parseDate(formData.get("deadline") as string),
    });
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/goals");
  return { success: true };
}

export async function deleteGoalAction(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  const id = (formData.get("id") as string) || "";
  await deleteGoal(id, user.id);
  revalidatePath("/goals");
  return { success: true };
}

export async function contributeGoalAction(
  prevState: unknown,
  formData: FormData
) {
  const user = await requireUser();
  const id = (formData.get("id") as string) || "";
  try {
    await contributeToGoal(
      id,
      user.id,
      (formData.get("walletId") as string) || "",
      Number(formData.get("amount")) || 0
    );
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/goals");
  return { success: true };
}

export async function setGoalStatusAction(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  const id = (formData.get("id") as string) || "";
  const status = (formData.get("status") as "ACTIVE" | "ACHIEVED") || "ACTIVE";
  await setGoalStatus(id, user.id, status);
  revalidatePath("/goals");
  return { success: true };
}
