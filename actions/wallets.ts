"use server";

import { revalidatePath } from "next/cache";

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import type { WalletType, AssetType } from "@/generated/prisma/client";

export async function createWallet(
  prevState: unknown,
  formData: FormData
) {
  const user = await requireUser();

  const name = (formData.get("name") as string || "").trim();
  const walletType = formData.get("walletType") as WalletType;
  const assetType = formData.get("assetType") as AssetType;
  const currency = formData.get("currency") as string;
  const balance = Number(formData.get("balance")) || 0;
  const creditLimitRaw = formData.get("creditLimit") as string;

  if (!name) return { error: "Tên ví không được để trống." };

  const isCreditCard = walletType === "CREDIT_CARD";
  const creditLimit = isCreditCard && creditLimitRaw ? Number(creditLimitRaw) : null;

  await db.wallet.create({
    data: {
      userId: user.id,
      name,
      walletType,
      assetType,
      currency: currency || "VND",
      balance: isCreditCard ? 0 : balance,
      creditLimit,
    },
  });

  revalidatePath("/wallets");
  revalidatePath("/dashboard");
  return { success: true };
}

// BR-10: Xóa ví -> đánh dấu isArchived để bảo toàn lịch sử
export async function archiveWallet(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  const id = (formData.get("id") as string) || "";
  await db.wallet.updateMany({
    where: { id, userId: user.id },
    data: { isArchived: true },
  });

  revalidatePath("/wallets");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function restoreWallet(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  const id = (formData.get("id") as string) || "";
  await db.wallet.updateMany({
    where: { id, userId: user.id },
    data: { isArchived: false },
  });

  revalidatePath("/wallets");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function updateWallet(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  const id = (formData.get("id") as string) || "";
  const name = (formData.get("name") as string || "").trim();
  const creditLimitRaw = formData.get("creditLimit") as string;

  if (!name) return { error: "Tên ví không được để trống." };

  const current = await db.wallet.findFirst({
    where: { id, userId: user.id, deletedAt: null },
    select: { walletType: true },
  });
  if (!current) return { error: "Ví không tồn tại." };

  await db.wallet.updateMany({
    where: { id, userId: user.id, deletedAt: null },
    data: {
      name,
      creditLimit:
        current.walletType === "CREDIT_CARD" && creditLimitRaw
          ? Number(creditLimitRaw)
          : null,
    },
  });

  revalidatePath("/wallets");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function deleteWallet(prevState: unknown, formData: FormData) {
  const user = await requireUser();
  const id = (formData.get("id") as string) || "";

  const wallet = await db.wallet.findFirst({
    where: { id, userId: user.id, deletedAt: null },
  });
  if (!wallet) return { error: "Ví không tồn tại." };

  if (Number(wallet.balance) !== 0) {
    return {
      error: `Ví còn số dư ${Number(wallet.balance).toLocaleString("vi-VN")} đ. Hãy chuyển/mua 0đ trước khi xóa.`,
    };
  }

  const txCount = await db.transaction.count({
    where: { walletId: id, userId: user.id, deletedAt: null },
  });
  const txInCount = await db.transaction.count({
    where: { toWalletId: id, userId: user.id, deletedAt: null },
  });
  const totalTx = txCount + txInCount;
  if (totalTx > 0) {
    return {
      error: `Ví đang có ${totalTx} giao dịch đang hoạt động. Hãy xóa giao dịch trước, hoặc dùng Lưu trữ để ẩn.`,
    };
  }

  await db.wallet.updateMany({
    where: { id, userId: user.id, deletedAt: null },
    data: { deletedAt: new Date() },
  });

  revalidatePath("/wallets");
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  return { success: true };
}