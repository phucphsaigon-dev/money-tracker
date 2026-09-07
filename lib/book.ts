import { db } from "@/lib/db";
import { applyDelta, isLiability } from "@/lib/effects";

export function monthParts(date: Date): { year: number; month: number } {
  return { year: date.getFullYear(), month: date.getMonth() + 1 };
}

export function monthStart(year: number, month: number) {
  return new Date(year, month - 1, 1);
}

export function monthEnd(year: number, month: number) {
  return new Date(year, month, 1);
}

export async function getClosure(
  userId: string,
  year: number,
  month: number
) {
  return db.bookClosure.findUnique({
    where: { userId_year_month: { userId, year, month } },
    include: { snapshots: true },
  });
}

/**
 * Kỳ đã khoá sổ thì không được tạo/sửa/xoá giao dịch trong kỳ đó (BR-khoá sổ).
 */
export async function assertBookOpen(userId: string, date: Date) {
  const { year, month } = monthParts(date ?? new Date());
  const closure = await db.bookClosure.findUnique({
    where: { userId_year_month: { userId, year, month } },
  });
  if (closure) {
    throw new Error(
      `Kỳ ${month}/${year} đã khoá sổ. Cần mở khoá trước khi thay đổi giao dịch trong kỳ này.`
    );
  }
}

type EffectRow = {
  type: string;
  amount: number;
  walletId: string;
  toWalletId: string | null;
  amountIn: number | null;
  fee: number;
};

/**
 * Ảnh hưởng của một giao dịch lên ví w (theo đúng logic tính số dư BR-03/BR-04).
 */
function txEffectOnWallet(t: EffectRow, w: { id: string; assetType: string }) {
  if (t.walletId === w.id) {
    const sourceEffect = applyDelta(
      isLiability(w),
      t.type === "TRANSFER" ? -(t.amount + t.fee) : t.type === "INCOME" ? t.amount : -t.amount
    );
    if (t.type !== "TRANSFER") return sourceEffect;
  }
  if (t.type === "TRANSFER" && t.toWalletId === w.id) {
    return applyDelta(isLiability(w), t.amountIn ?? t.amount);
  }
  if (t.walletId === w.id && t.type === "TRANSFER") {
    return applyDelta(isLiability(w), -(t.amount + t.fee));
  }
  return 0;
}

type WalletRow = { id: string; assetType: string };

function effectSum(rows: EffectRow[], wallet: WalletRow) {
  return rows.reduce((sum, t) => sum + txEffectOnWallet(t, wallet), 0);
}

export type PeriodResult = {
  year: number;
  month: number;
  closed: boolean;
  closedAt: Date | null;
  totalIncome: number;
  totalExpense: number;
  balance: number;
  totalAssetOpening: number;
  totalAssetClosing: number;
  totalLiability: number;
  wallets: Array<{
    id: string;
    name: string;
    currency: string;
    assetType: string;
    isArchived: boolean;
    balance: number;
    openingBalance: number;
    closingBalance: number;
    income: number;
    expense: number;
  }>;
};

/**
 * Báo cáo thu/chi + số dư đầu/cuối kỳ cho từng ví.
 * - closing = balance hiện tại − Σ ảnh hưởng của giao dịch SAU kỳ
 * - opening = closing − Σ ảnh hưởng của giao dịch TRONG kỳ
 */
export async function computePeriodReport(
  userId: string,
  year: number,
  month: number,
  client: typeof db = db
): Promise<PeriodResult> {
  const start = monthStart(year, month);
  const end = monthEnd(year, month);

  const [wallets, closure, monthTxs, afterTxs] = await Promise.all([
    client.wallet.findMany({
      where: { userId, deletedAt: null },
      orderBy: [{ isArchived: "asc" }, { createdAt: "asc" }],
    }),
    client.bookClosure.findUnique({
      where: { userId_year_month: { userId, year, month } },
    }),
    client.transaction.findMany({
      where: { userId, deletedAt: null, date: { gte: start, lt: end } },
    }),
    client.transaction.findMany({
      where: { userId, deletedAt: null, date: { gte: end } },
    }),
  ]);

  const totalIncome = monthTxs
    .filter((t) => t.type === "INCOME")
    .reduce((s, t) => s + Number(t.amount), 0);
  const totalExpense = monthTxs
    .filter((t) => t.type === "EXPENSE")
    .reduce((s, t) => s + Number(t.amount), 0);

  const monthRows: EffectRow[] = monthTxs.map((t) => ({
    type: t.type,
    amount: Number(t.amount),
    walletId: t.walletId,
    toWalletId: t.toWalletId,
    amountIn: t.amountIn === null ? null : Number(t.amountIn),
    fee: Number(t.fee),
  }));
  const afterRows: EffectRow[] = afterTxs.map((t) => ({
    type: t.type,
    amount: Number(t.amount),
    walletId: t.walletId,
    toWalletId: t.toWalletId,
    amountIn: t.amountIn === null ? null : Number(t.amountIn),
    fee: Number(t.fee),
  }));

  const walletEffectCache = new Map<string, { income: number; expense: number }>();
  for (const t of monthTxs) {
    if (t.type === "INCOME") {
      walletEffectCache.set(t.walletId, {
        income: (walletEffectCache.get(t.walletId)?.income ?? 0) + Number(t.amount),
        expense: walletEffectCache.get(t.walletId)?.expense ?? 0,
      });
    } else if (t.type === "EXPENSE") {
      walletEffectCache.set(t.walletId, {
        income: walletEffectCache.get(t.walletId)?.income ?? 0,
        expense: (walletEffectCache.get(t.walletId)?.expense ?? 0) + Number(t.amount),
      });
    }
  }

  // Tổng Net Worth kỳ: dựa trên asset/liability tại điểm cuối kỳ
  let totalAssetClosing = 0;
  let totalLiability = 0;

  const walletsReport = wallets.map((w) => {
    const closingBalance = Number(w.balance) - effectSum(afterRows, w);
    const within = effectSum(monthRows, w);
    const openingBalance = closingBalance - within;
    const iw = walletEffectCache.get(w.id);
    if (w.assetType === "ASSET") totalAssetClosing += closingBalance;
    else totalLiability += closingBalance;

    return {
      id: w.id,
      name: w.name,
      currency: w.currency,
      assetType: w.assetType,
      isArchived: w.isArchived,
      balance: Number(w.balance),
      openingBalance,
      closingBalance,
      income: iw?.income ?? 0,
      expense: iw?.expense ?? 0,
    };
  });

  return {
    year,
    month,
    closed: !!closure,
    closedAt: closure?.closedAt ?? null,
    totalIncome,
    totalExpense,
    balance: totalIncome - totalExpense,
    totalAssetOpening: walletsReport
      .filter((w) => w.assetType === "ASSET")
      .reduce((s, w) => s + w.openingBalance, 0),
    totalAssetClosing,
    totalLiability,
    wallets: walletsReport,
  };
}

/**
 * Đóng sổ kỳ: lưu snapshot số dư đầu/cuối từng ví + tổng thu/chi (atomic).
 */
export async function closeBook(userId: string, year: number, month: number) {
  return db.$transaction(async (tx) => {
    const existing = await tx.bookClosure.findUnique({
      where: { userId_year_month: { userId, year, month } },
    });
    if (existing) throw new Error(`Kỳ ${month}/${year} đã khoá sổ.`);

    const report = await computePeriodReport(userId, year, month, tx as typeof db);

    return tx.bookClosure.create({
      data: {
        userId,
        year,
        month,
        totalIncome: report.totalIncome,
        totalExpense: report.totalExpense,
        snapshots: {
          create: report.wallets.map((w) => ({
            walletId: w.id,
            openingBalance: w.openingBalance,
            closingBalance: w.closingBalance,
          })),
        },
      },
    });
  });
}

export async function openBook(userId: string, year: number, month: number) {
  const result = await db.bookClosure.deleteMany({
    where: { userId, year, month },
  });
  return result;
}