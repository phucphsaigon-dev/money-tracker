import Link from "next/link";

import { getCategories, getTransactions, getWallets } from "@/lib/data";
import { formatCurrency } from "@/lib/format";
import { QuickAddForm } from "@/components/quick-add";
import { DeleteTransactionButton } from "@/components/delete-transaction";

export const metadata = { title: "Giao dịch" };

export default async function TransactionsPage({
  searchParams,
}: PageProps<"/transactions">) {
  const params = await searchParams;
  const q = (key: string) =>
    typeof params?.[key] === "string" ? params[key] : undefined;
  const [categories, wallets, { transactions, total }] = await Promise.all([
    getCategories(),
    getWallets(),
    getTransactions({
      type: q("type") as "INCOME" | "EXPENSE" | "TRANSFER" | undefined,
      categoryId: q("categoryId"),
      walletId: q("walletId"),
      month: q("month"),
      query: q("query"),
    }),
  ]);

  const walletOptions = wallets.map((w) => ({ id: w.id, name: w.name }));
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const currentMonth = new Date().toISOString().slice(0, 7);

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-zinc-900">Giao dịch</h1>
        <Link
          href="/transactions/new"
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700"
        >
          + Thêm
        </Link>
      </header>

      <QuickAddForm wallets={walletOptions} categories={categories} />

      {/* Bộ lọc */}
      <form className="grid gap-2 sm:grid-cols-5">
        <select
          name="type"
          defaultValue={q("type") ?? ""}
          className="rounded-lg border border-zinc-200 px-2 py-1.5 text-sm outline-none"
        >
          <option value="">Tất cả loại</option>
          <option value="INCOME">Thu nhập</option>
          <option value="EXPENSE">Chi tiêu</option>
          <option value="TRANSFER">Chuyển khoản</option>
        </select>
        <select
          name="categoryId"
          defaultValue={q("categoryId") ?? ""}
          className="rounded-lg border border-zinc-200 px-2 py-1.5 text-sm outline-none"
        >
          <option value="">Tất cả danh mục</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>
        <select
          name="walletId"
          defaultValue={q("walletId") ?? ""}
          className="rounded-lg border border-zinc-200 px-2 py-1.5 text-sm outline-none"
        >
          <option value="">Tất cả ví</option>
          {wallets.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
        <select
          name="month"
          defaultValue={q("month") ?? ""}
          className="rounded-lg border border-zinc-200 px-2 py-1.5 text-sm outline-none"
        >
          <option value="">Tất cả thời gian</option>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
            return (
              <option key={key} value={key}>
                {d.toLocaleDateString("vi-VN", { month: "long", year: "numeric" })}
              </option>
            );
          })}
          <option value={currentMonth}>Tháng hiện tại</option>
        </select>
        <button
          type="submit"
          className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm font-medium text-zinc-600 transition hover:bg-zinc-100"
        >
          Lọc
        </button>
      </form>

      {/* Danh sách */}
      <div className="rounded-xl bg-white shadow-sm">
        <div className="border-b border-zinc-100 px-5 py-3 text-xs font-medium text-zinc-400">
          {total} giao dịch
        </div>
        <ul className="divide-y divide-zinc-100">
          {transactions.map((t) => {
            const color = categoryMap.get(t.categoryId ?? "");
            return (
              <li key={t.id} className="flex items-center gap-3 px-5 py-3">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-lg"
                  style={{ backgroundColor: "rgba(0,0,0,0.04)" }}
                >
                  {t.type === "TRANSFER" ? "🔁" : (color?.icon ?? "📦")}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-zinc-800">
                    {t.note || color?.name || "Chuyển khoản"}
                  </p>
                  <p className="text-xs text-zinc-400">
                    {color?.name ?? ""}
                    {color && "/"}
                    {t.wallet.name}
                    {t.type === "TRANSFER" && t.toWallet
                      ? ` → ${t.toWallet.name}`
                      : ""}{" "}
                    •{" "}
                    {t.date.toLocaleDateString("vi-VN", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <div className="text-right">
                  <p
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
                  </p>
                  {Number(t.fee) > 0 && (
                    <p className="text-xs text-zinc-400">+ phí {formatCurrency(t.fee)}</p>
                  )}
                </div>
                {t.type !== "TRANSFER" && (
                  <Link
                    href={`/transactions/${t.id}/edit`}
                    className="rounded p-1 text-xs text-zinc-300 transition hover:bg-zinc-100 hover:text-zinc-600"
                    title="Sửa"
                  >
                    ✏️
                  </Link>
                )}
                <DeleteTransactionButton id={t.id} />
              </li>
            );
          })}
          {transactions.length === 0 && (
            <li className="py-12 text-center text-sm text-zinc-400">
              Không có giao dịch phù hợp.
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}