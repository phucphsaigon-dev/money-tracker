import { getCategories, getRecurrings, getWallets } from "@/lib/data";
import { formatCurrency, formatShortDate } from "@/lib/format";
import {
  CreateRecurringForm,
  DeleteRecurringButton,
  ToggleRecurringButton,
} from "@/components/recurring-forms";

export const metadata = { title: "Giao dịch định kỳ" };

const FREQ_LABELS: Record<string, string> = {
  DAILY: "Hàng ngày",
  WEEKLY: "Hàng tuần",
  MONTHLY: "Hàng tháng",
  YEARLY: "Hàng năm",
};

export default async function RecurringPage() {
  const [recurrings, categories, wallets] = await Promise.all([
    getRecurrings(),
    getCategories(),
    getWallets(),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-zinc-900">Giao dịch định kỳ</h1>

      <CreateRecurringForm
        wallets={wallets.map((w) => ({ id: w.id, name: w.name }))}
        categories={categories}
      />

      {recurrings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 bg-white p-8 text-center text-sm text-zinc-400">
          Chưa có giao dịch định kỳ. Tạo giao dịch lặp lại để tự động ghi nhận
          thu/chi theo chu kỳ.
        </div>
      ) : (
        <div className="space-y-3">
          {recurrings.map((r) => (
            <div
              key={r.id}
              className={`rounded-xl border border-zinc-100 bg-white p-4 shadow-sm ${
                !r.isActive ? "opacity-60" : ""
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-100 text-lg">
                  {r.category?.icon ?? (r.type === "INCOME" ? "💰" : "📦")}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-zinc-900">
                    {r.category?.name ?? (r.type === "INCOME" ? "Thu nhập" : "Chi tiêu")}
                    <span className="ml-2 text-xs text-zinc-400">
                      {FREQ_LABELS[r.frequency]}
                    </span>
                  </p>
                  <p className="text-xs text-zinc-400">
                    {r.wallet.name} • lần tới: {formatShortDate(r.nextRunDate)}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={`text-sm font-semibold ${
                      r.type === "INCOME"
                        ? "text-emerald-600"
                        : "text-red-600"
                    }`}
                  >
                    {r.type === "INCOME" ? "+" : "-"}
                    {formatCurrency(r.amount)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <ToggleRecurringButton id={r.id} isActive={r.isActive} />
                  <DeleteRecurringButton id={r.id} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
