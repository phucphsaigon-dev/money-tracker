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