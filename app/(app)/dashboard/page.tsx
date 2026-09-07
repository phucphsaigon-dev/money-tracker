import Link from "next/link";

import { getDashboardData } from "@/lib/data";
import { formatCurrency } from "@/lib/format";
import { DonutChart } from "@/components/donut-chart";

export default async function DashboardPage() {
  const data = await getDashboardData();
  const {
    netWorth,
    totalAsset,
    totalLiability,
    monthIncome,
    monthExpense,
    monthBalance,
    expensePie,
    recent,
  } = data;

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-zinc-900">
          Xin chào, {data.user.name}
        </h1>
        <Link
          href="/transactions/new"
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700"
        >
          + Thêm giao dịch
        </Link>
      </header>

      {/* Cards tổng quan */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <p className="text-xs text-zinc-500">Tổng tài sản ròng</p>
          <p
            className={`mt-1 text-lg font-bold ${
              netWorth >= 0 ? "text-emerald-600" : "text-red-600"
            }`}
          >
            {formatCurrency(netWorth)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <p className="text-xs text-zinc-500">Tổng tài sản</p>
          <p className="mt-1 text-lg font-bold text-zinc-900">
            {formatCurrency(totalAsset)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <p className="text-xs text-zinc-500">Dư nợ (thẻ tín dụng)</p>
          <p className="mt-1 text-lg font-bold text-red-600">
            {formatCurrency(totalLiability)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <p className="text-xs text-zinc-500">Chênh lệch tháng này</p>
          <p
            className={`mt-1 text-lg font-bold ${
              monthBalance >= 0 ? "text-emerald-600" : "text-red-600"
            }`}
          >
            {formatCurrency(monthBalance)}
          </p>
        </div>
      </div>

      {/* Thu - chi tháng */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-zinc-500">
            Thu trong tháng
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {formatCurrency(monthIncome)}
          </p>
        </div>
        <div className="rounded-xl bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-zinc-500">
            Chi trong tháng
          </p>
          <p className="mt-1 text-2xl font-bold text-red-600">
            {formatCurrency(monthExpense)}
          </p>
        </div>
      </div>

      {/* Chi tiêu theo danh mục */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-zinc-900">
            Chi tiêu tháng này theo danh mục
          </h2>
          <div className="mt-4 flex items-center gap-6">
            <DonutChart
              data={expensePie.map((e) => ({
                name: e.name,
                value: e.amount,
                color: e.color,
              }))}
            />
            <div className="flex-1 space-y-2">
              {expensePie.slice(0, 6).map((entry) => (
                <div
                  key={entry.name}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="flex items-center gap-2 text-zinc-600">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: entry.color }}
                    />
                    {entry.icon} {entry.name}
                  </span>
                  <span className="font-medium text-zinc-900">
                    {formatCurrency(entry.amount)}
                  </span>
                </div>
              ))}
              {expensePie.length === 0 && (
                <p className="text-sm text-zinc-400">
                  Chưa có chi tiêu trong tháng này.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Giao dịch gần đây */}
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-zinc-900">Giao dịch gần đây</h2>
            <Link
              href="/transactions"
              className="text-sm font-medium text-zinc-500 hover:text-zinc-900"
            >
              Xem tất cả →
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-zinc-100">
            {recent.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-100 text-lg">
                  {t.category?.icon ?? (t.type === "TRANSFER" ? "🔁" : "📦")}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-zinc-800">
                    {t.note || t.category?.name || "Chuyển khoản"}
                  </p>
                  <p className="text-xs text-zinc-400">{t.wallet.name}</p>
                </div>
                <span
                  className={`text-sm font-semibold ${
                    t.type === "INCOME"
                      ? "text-emerald-600"
                      : t.type === "EXPENSE"
                        ? "text-red-600"
                        : "text-zinc-600"
                  }`}
                >
                  {t.type === "INCOME"
                    ? `+${formatCurrency(t.amount)}`
                    : t.type === "EXPENSE"
                      ? `-${formatCurrency(t.amount)}`
                      : `→ ${formatCurrency(t.amount)}`}
                </span>
              </li>
            ))}
            {recent.length === 0 && (
              <p className="py-6 text-center text-sm text-zinc-400">
                Chưa có giao dịch nào.
              </p>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}