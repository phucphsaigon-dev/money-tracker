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

export async function createDefaultData(userId: string) {
  const [expenseCategories, incomeCategories] = await Promise.all([
    db.category.createMany({
      data: DEFAULT_EXPENSE_CATEGORIES.map((c) => ({
        ...c,
        userId,
        type: "EXPENSE",
        isDefault: true,
      })),
    }),
    db.category.createMany({
      data: DEFAULT_INCOME_CATEGORIES.map((c) => ({
        ...c,
        userId,
        type: "INCOME",
        isDefault: true,
      })),
    }),
  ]);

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

  return { expenseCategories, incomeCategories, wallet };
}