import { db } from "@/lib/db";

const DEFAULT_EXPENSE_CATEGORIES = [
  { name: "Ăn uống", icon: "🍜", color: "#ef4444" },
  { name: "Di chuyển", icon: "🚕", color: "#f97316" },
  { name: "Nhà ở", icon: "🏠", color: "#eab308" },
  { name: "Hóa đơn", icon: "🧾", color: "#84cc16" },
  { name: "Mua sắm", icon: "🛍️", color: "#06b6d4" },
  { name: "Giải trí", icon: "🎬", color: "#8b5cf6" },
  { name: "Y tế", icon: "💊", color: "#ec4899" },
  { name: "Giáo dục", icon: "📚", color: "#3b82f6" },
  { name: "Du lịch", icon: "✈️", color: "#14b8a6" },
  { name: "Khác", icon: "📦", color: "#6b7280" },
];

const DEFAULT_INCOME_CATEGORIES = [
  { name: "Lương", icon: "💰", color: "#16a34a" },
  { name: "Thưởng", icon: "🎁", color: "#4ade80" },
  { name: "Đầu tư", icon: "📈", color: "#22c55e" },
  { name: "Kinh doanh", icon: "🏪", color: "#15803d" },
  { name: "Lãi/Quà", icon: "💝", color: "#86efac" },
  { name: "Khác", icon: "📦", color: "#6b7280" },
];

async function ensureCategories(
  userId: string,
  items: { name: string; icon: string; color: string }[],
  type: "EXPENSE" | "INCOME"
) {
  const existing = await db.category.findMany({
    where: { userId, type, deletedAt: null },
    select: { name: true },
  });
  const existingNames = new Set(existing.map((c) => c.name));
  const missing = items.filter((c) => !existingNames.has(c.name));
  if (missing.length > 0) {
    await db.category.createMany({
      data: missing.map((c) => ({
        ...c,
        userId,
        type,
        isDefault: true,
      })),
    });
  }
}

export async function createDefaultData(userId: string) {
  // Idempotent: chỉ tạo phần còn thiếu, không tạo trùng khi gọi lại
  await Promise.all([
    ensureCategories(userId, DEFAULT_EXPENSE_CATEGORIES, "EXPENSE"),
    ensureCategories(userId, DEFAULT_INCOME_CATEGORIES, "INCOME"),
  ]);

  const walletCount = await db.wallet.count({
    where: { userId, deletedAt: null },
  });
  if (walletCount > 0) return null;

  const wallet = await db.wallet.create({
    data: {
      userId,
      name: "Tiền mặt",
      walletType: "CASH",
      assetType: "ASSET",
      currency: "VND",
      balance: 0,
    },
  });

  return { wallet };
}