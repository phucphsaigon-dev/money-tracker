import "server-only";

import { cache } from "react";

import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import type { TransactionType } from "@/lib/transactions";

export const getCategories = cache(async () => {
  const user = await requireUser();
  return db.category.findMany({
    where: { userId: user.id, deletedAt: null },
    orderBy: [{ type: "asc" }, { name: "asc" }],
  });
});

export const getWallets = cache(async () => {
  const user = await requireUser();
  const wallets = await db.wallet.findMany({
    where: { userId: user.id, deletedAt: null },
    orderBy: [{ isArchived: "asc" }, { createdAt: "asc" }],
  });
  // Decimal -> number để truyền xuống Client Components
  return wallets.map((w) => ({
    ...w,
    balance: Number(w.balance),
    creditLimit: w.creditLimit === null ? null : Number(w.creditLimit),
  }));
});

export type TransactionFilters = {
  type?: TransactionType;
  categoryId?: string;
  walletId?: string;
  month?: string; // YYYY-MM
  query?: string;
};

export const getTransactions = cache(
  async (filters: TransactionFilters = {}) => {
    const user = await requireUser();

    const where: {
      userId: string;
      deletedAt: null;
      type?: TransactionType;
      categoryId?: string;
      walletId?: string;
      date?: { gte?: Date; lte?: Date };
      note?: { contains: string; mode: "insensitive" };
    } = { userId: user.id, deletedAt: null };

    if (filters.type) where.type = filters.type;
    if (filters.categoryId) where.categoryId = filters.categoryId;
    if (filters.walletId) where.walletId = filters.walletId;
    if (filters.month) {
      const [year, month] = filters.month.split("-").map(Number);
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 1);
      where.date = { gte: start, lte: end };
    }
    if (filters.query) {
      where.note = { contains: filters.query, mode: "insensitive" };
    }

    const [transactions, total] = await Promise.all([
      db.transaction.findMany({
        where,
        include: {
          category: {
            select: { id: true, name: true, icon: true, color: true, type: true },
          },
          wallet: { select: { id: true, name: true, currency: true } },
          toWallet: { select: { id: true, name: true, currency: true } },
        },
        orderBy: [{ date: "desc" }, { createdAt: "desc" }],
        take: 100,
      }),
      db.transaction.count({ where }),
    ]);

    return {
      transactions: transactions.map((t) => ({
        ...t,
        amount: Number(t.amount),
        amountIn: t.amountIn === null ? null : Number(t.amountIn),
        exchangeRate: t.exchangeRate === null ? null : Number(t.exchangeRate),
        fee: Number(t.fee),
      })),
      total,
    };
  }
);

export const getTransaction = cache(async (id: string) => {
  const user = await requireUser();
  const transaction = await db.transaction.findFirst({
    where: { id, userId: user.id, deletedAt: null },
    include: {
      category: { select: { id: true, name: true, icon: true, color: true, type: true } },
      wallet: { select: { id: true, name: true, currency: true } },
      toWallet: { select: { id: true, name: true, currency: true } },
    },
  });
  if (!transaction) return null;
  return {
    ...transaction,
    amount: Number(transaction.amount),
    amountIn: transaction.amountIn === null ? null : Number(transaction.amountIn),
    exchangeRate: transaction.exchangeRate === null ? null : Number(transaction.exchangeRate),
    fee: Number(transaction.fee),
  };
});

export const getBudgets = cache(async () => {
  const user = await requireUser();

  const budgets = await db.budget.findMany({
    where: { userId: user.id, deletedAt: null },
    include: {
      category: { select: { id: true, name: true, icon: true, color: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const allExpenses = await db.transaction.groupBy({
    by: ["categoryId"],
    where: {
      userId: user.id,
      deletedAt: null,
      type: "EXPENSE",
      date: { gte: monthStart, lte: monthEnd },
    },
    _sum: { amount: true },
  });

  const spentByCategory = new Map<string, number>();
  let totalSpent = 0;
  for (const row of allExpenses) {
    if (!row.categoryId) continue;
    const amount = Number(row._sum.amount ?? 0);
    spentByCategory.set(row.categoryId, amount);
    totalSpent += amount;
  }

  return {
    budgets: budgets.map((budget) => {
      const spent = budget.categoryId
        ? (spentByCategory.get(budget.categoryId) ?? 0)
        : totalSpent;
      const amount = Number(budget.amount);
      return { ...budget, amount, spent, percent: amount ? (spent / amount) * 100 : 0 };
    }),
    totalSpent,
  };
});

export const getTemplates = cache(async () => {
  const user = await requireUser();
  const templates = await db.template.findMany({
    where: { userId: user.id },
    include: { category: { select: { id: true, name: true, icon: true, color: true, type: true } } },
    orderBy: { sortOrder: "asc" },
  });
  return templates.map((t) => ({ ...t, amount: Number(t.amount) }));
});

export const getDashboardData = cache(async () => {
  const user = await requireUser();

  const [wallets, categories] = await Promise.all([
    db.wallet.findMany({
      where: { userId: user.id, deletedAt: null, isArchived: false },
    }),
    getCategories(),
  ]);

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const transactions = await db.transaction.findMany({
    where: {
      userId: user.id,
      deletedAt: null,
      date: { gte: monthStart, lte: monthEnd },
    },
    include: {
      category: { select: { id: true, name: true, icon: true, color: true } },
      wallet: { select: { id: true, name: true } },
      toWallet: { select: { id: true, name: true } },
    },
    orderBy: { date: "desc" },
  });

  const totalAsset = wallets
    .filter((w) => w.assetType === "ASSET")
    .reduce((sum, w) => sum + Number(w.balance), 0);
  const totalLiability = wallets
    .filter((w) => w.assetType === "LIABILITY")
    .reduce((sum, w) => sum + Number(w.balance), 0);
  const netWorth = totalAsset - totalLiability;

  let monthIncome = 0;
  let monthExpense = 0;
  const expenseByCategory = new Map<
    string,
    { amount: number; name: string; icon?: string; color?: string }
  >();

  for (const t of transactions) {
    if (t.type === "INCOME") monthIncome += Number(t.amount);
    else if (t.type === "EXPENSE") {
      monthExpense += Number(t.amount);
      const catId = t.categoryId ?? "uncategorized";
      const existing = expenseByCategory.get(catId);
      const entry = {
        amount: (existing?.amount ?? 0) + Number(t.amount),
        name: t.category?.name ?? "Khác",
        icon: t.category?.icon ?? "📦",
        color: t.category?.color ?? "#6b7280",
      };
      expenseByCategory.set(catId, entry);
    }
  }

  const recent = await db.transaction.findMany({
    where: { userId: user.id, deletedAt: null },
    include: {
      category: { select: { id: true, name: true, icon: true, color: true } },
      wallet: { select: { id: true, name: true } },
      toWallet: { select: { id: true, name: true } },
    },
    orderBy: { date: "desc" },
    take: 10,
  });

  const expensePie = Array.from(expenseByCategory.values()).sort(
    (a, b) => b.amount - a.amount
  );

  return {
    user,
    wallets: wallets.map((w) => ({
      ...w,
      balance: Number(w.balance),
      creditLimit: w.creditLimit === null ? null : Number(w.creditLimit),
    })),
    categories,
    totalAsset,
    totalLiability,
    netWorth,
    monthIncome,
    monthExpense,
    monthBalance: monthIncome - monthExpense,
    expensePie,
    recent: recent.map((t) => ({
      ...t,
      amount: Number(t.amount),
      amountIn: t.amountIn === null ? null : Number(t.amountIn),
      fee: Number(t.fee),
    })),
    monthTransactions: transactions.map((t) => ({
      ...t,
      amount: Number(t.amount),
      amountIn: t.amountIn === null ? null : Number(t.amountIn),
      fee: Number(t.fee),
    })),
  };
});

export const getRecurrings = cache(async () => {
  const user = await requireUser();
  const items = await db.recurringTransaction.findMany({
    where: { userId: user.id, deletedAt: null },
    include: {
      wallet: { select: { id: true, name: true } },
      category: { select: { id: true, name: true, icon: true, color: true } },
    },
    orderBy: [{ isActive: "desc" }, { nextRunDate: "asc" }],
  });
  return items.map((r) => ({ ...r, amount: Number(r.amount) }));
});

export const getGoals = cache(async () => {
  const user = await requireUser();
  const goals = await db.goal.findMany({
    where: { userId: user.id, deletedAt: null },
    orderBy: { status: "asc" },
  });
  return goals.map((g) => ({
    ...g,
    targetAmount: Number(g.targetAmount),
    currentAmount: Number(g.currentAmount),
    percent:
      Number(g.targetAmount) > 0
        ? Math.min(
            (Number(g.currentAmount) / Number(g.targetAmount)) * 100,
            100
          )
        : 0,
  }));
});