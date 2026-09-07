"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { closeBook, openBook, monthEnd } from "@/lib/book";

export async function closeBookAction(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  const year = Number(formData.get("year"));
  const month = Number(formData.get("month"));
  if (!year || !month) return { error: "Kỳ không hợp lệ." };

  const end = monthEnd(year, month);
  if (end.getTime() > new Date().getTime()) {
    return { error: "Không thể khoá sổ kỳ chưa kết thúc." };
  }

  try {
    await closeBook(user.id, year, month);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Khoá sổ thất bại." };
  }

  revalidatePath("/bookkeeping");
  revalidatePath("/reports");
  return { success: true };
}

export async function openBookAction(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  const year = Number(formData.get("year"));
  const month = Number(formData.get("month"));
  if (!year || !month) return { error: "Kỳ không hợp lệ." };

  await openBook(user.id, year, month);

  revalidatePath("/bookkeeping");
  revalidatePath("/reports");
  return { success: true };
}