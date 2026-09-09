"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import {
  createRecurring,
  deleteRecurring,
  processDueRecurrings,
  setRecurringActive,
  updateRecurring,
} from "@/lib/recurring";
import type { RecurringFrequency } from "@/lib/recurring";

function parseDate(value: string | null): Date | undefined {
  if (!value) return undefined;
  const d = new Date(value);
  return isNaN(d.getTime()) ? undefined : d;
}

export async function createRecurringAction(
  prevState: unknown,
  formData: FormData
) {
  const user = await requireUser();
  try {
    await createRecurring({
      userId: user.id,
      walletId: (formData.get("walletId") as string) || "",
      categoryId: (formData.get("categoryId") as string) || null,
      type: (formData.get("type") as "INCOME" | "EXPENSE") || "EXPENSE",
      amount: Number(formData.get("amount")) || 0,
      frequency: (formData.get("frequency") as RecurringFrequency) || "MONTHLY",
      nextRunDate: parseDate(formData.get("nextRunDate") as string),
    });
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/recurring");
  return { success: true };
}

export async function updateRecurringAction(
  prevState: unknown,
  formData: FormData
) {
  const user = await requireUser();
  const id = (formData.get("id") as string) || "";
  try {
    await updateRecurring(id, user.id, {
      walletId: (formData.get("walletId") as string) || undefined,
      categoryId: (formData.get("categoryId") as string) || null,
      type: (formData.get("type") as "INCOME" | "EXPENSE") || undefined,
      amount: Number(formData.get("amount")) || undefined,
      frequency: (formData.get("frequency") as RecurringFrequency) || undefined,
      nextRunDate: parseDate(formData.get("nextRunDate") as string),
    });
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/recurring");
  return { success: true };
}

export async function deleteRecurringAction(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  const id = (formData.get("id") as string) || "";
  await deleteRecurring(id, user.id);
  revalidatePath("/recurring");
  return { success: true };
}

export async function toggleRecurringAction(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  const id = (formData.get("id") as string) || "";
  const active = (formData.get("isActive") as string) === "true";
  await setRecurringActive(id, user.id, active);
  revalidatePath("/recurring");
  return { success: true };
}

export async function runDueRecurringsAction() {
  const user = await requireUser();
  const count = await processDueRecurrings(user.id);
  revalidatePath("/recurring");
  return { count };
}
