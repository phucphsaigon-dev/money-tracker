"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function createCategory(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  const name = (formData.get("name") as string || "").trim();
  const type = (formData.get("type") as "INCOME" | "EXPENSE") || "EXPENSE";
  const icon = (formData.get("icon") as string) || undefined;
  const color = (formData.get("color") as string) || undefined;

  if (!name) return { error: "Tên danh mục không được để trống." };

  const existing = await db.category.findFirst({
    where: { userId: user.id, type, name, deletedAt: null },
  });
  if (existing) return { error: "Danh mục này đã tồn tại." };

  await db.category.create({
    data: {
      userId: user.id,
      name,
      type,
      icon: icon || null,
      color: color || null,
    },
  });

  revalidatePath("/categories");
  return { success: true };
}

export async function updateCategory(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  const id = (formData.get("id") as string) || "";
  const name = (formData.get("name") as string || "").trim();
  const icon = formData.get("icon") as string;
  const color = formData.get("color") as string;

  if (!name) return { error: "Tên danh mục không được để trống." };

  const category = await db.category.findFirst({
    where: { id, userId: user.id, deletedAt: null },
  });
  if (!category) return { error: "Danh mục không tồn tại." };

  const duplicate = await db.category.findFirst({
    where: {
      userId: user.id,
      type: category.type,
      name,
      deletedAt: null,
      id: { not: id },
    },
  });
  if (duplicate) return { error: "Danh mục này đã tồn tại." };

  await db.category.updateMany({
    where: { id, userId: user.id, deletedAt: null },
    data: {
      name,
      icon: icon || null,
      color: color || null,
    },
  });

  revalidatePath("/categories");
  revalidatePath("/transactions");
  return { success: true };
}

// BR-07: Xóa danh mục -> gán giao dịch cũ về danh mục "Khác"
export async function deleteCategory(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  const id = (formData.get("id") as string) || "";
  const category = await db.category.findFirst({
    where: { id, userId: user.id, deletedAt: null },
  });
  if (!category) return { error: "Danh mục không tồn tại." };
  if (category.isDefault)
    return { error: "Danh mục hệ thống không thể xóa." };

  // Tìm danh mục "Khác" cùng loại
  let fallback = await db.category.findFirst({
    where: {
      userId: user.id,
      type: category.type,
      name: "Khác",
      deletedAt: null,
    },
  });
  if (!fallback) {
    fallback = await db.category.create({
      data: {
        userId: user.id,
        name: "Khác",
        type: category.type,
        icon: "📦",
        color: "#6b7280",
        isDefault: true,
      },
    });
  }

  await db.$transaction([
    db.transaction.updateMany({
      where: { userId: user.id, categoryId: category.id },
      data: { categoryId: fallback.id },
    }),
    db.template.updateMany({
      where: { userId: user.id, categoryId: category.id },
      data: { categoryId: fallback.id },
    }),
    db.budget.updateMany({
      where: { userId: user.id, categoryId: category.id },
      data: { categoryId: fallback.id },
    }),
    db.category.update({
      where: { id: category.id },
      data: { deletedAt: new Date() },
    }),
  ]);

  revalidatePath("/categories");
  revalidatePath("/transactions");
  return { success: true };
}