"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { parseQuickInput } from "@/lib/parser";
import { createTransaction } from "@/lib/transactions";

export async function createTemplate(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  const name = (formData.get("name") as string || "").trim();
  const amount = Number(formData.get("amount")) || 0;
  const categoryId = (formData.get("categoryId") as string) || null;
  const note = (formData.get("note") as string) || "";

  if (!name) return { error: "Tên mẫu không được để trống." };

  const maxOrder = await db.template.aggregate({
    where: { userId: user.id },
    _max: { sortOrder: true },
  });

  await db.template.create({
    data: {
      userId: user.id,
      name: name.length > 50 ? name.slice(0, 50) : name,
      amount,
      categoryId: categoryId || null,
      note: note || undefined,
      sortOrder: (maxOrder._max.sortOrder ?? 0) + 1,
    },
  });

  revalidatePath("/templates");
  return { success: true };
}

export async function updateTemplate(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  const id = (formData.get("id") as string) || "";
  const name = (formData.get("name") as string || "").trim();
  const amount = Number(formData.get("amount")) || 0;
  const categoryId = (formData.get("categoryId") as string) || null;
  const note = (formData.get("note") as string) || "";

  if (!name) return { error: "Tên mẫu không được để trống." };

  const template = await db.template.findFirst({
    where: { id, userId: user.id },
  });
  if (!template) return { error: "Mẫu không tồn tại." };

  await db.template.updateMany({
    where: { id, userId: user.id },
    data: {
      name: name.slice(0, 50),
      amount,
      categoryId: categoryId || null,
      note: note || null,
    },
  });

  revalidatePath("/templates");
  return { success: true };
}

export async function deleteTemplate(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  const id = (formData.get("id") as string) || "";
  await db.template.deleteMany({ where: { id, userId: user.id } });

  revalidatePath("/templates");
  return { success: true };
}

// 1-click tạo giao dịch từ template (client component gọi trực tiếp)
export async function applyTemplate(
  id: string,
  walletId: string
): Promise<{ error?: string; success?: boolean }> {
  const user = await requireUser();
  const template = await db.template.findFirst({
    where: { id, userId: user.id },
  });
  if (!template) return { error: "Mẫu không tồn tại." };
  if (!walletId) return { error: "Vui lòng chọn ví." };

  // Xác định loại giao dịch từ danh mục
  const category = template.categoryId
    ? await db.category.findFirst({
        where: { id: template.categoryId, userId: user.id },
      })
    : null;
  const type = category?.type === "INCOME" ? "INCOME" : "EXPENSE";

  // Hỗ trợ mẫu dạng text như "35k ca phe"
  const parsed = parseQuickInput(template.name);
  const amount =
    Number(template.amount) > 0 ? Number(template.amount) : (parsed.amount ?? 0);
  if (!(amount > 0)) return { error: "Mẫu chưa có số tiền." };

  const note = template.note ?? (parsed.note || template.name);

  try {
    await createTransaction({
      userId: user.id,
      type,
      amount,
      walletId,
      categoryId: template.categoryId,
      note,
    });
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message
          : "Có lỗi khi tạo giao dịch.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  return { success: true };
}