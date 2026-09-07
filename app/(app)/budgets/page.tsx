import { getBudgets, getCategories } from "@/lib/data";
import { formatCurrency } from "@/lib/format";
import { CreateBudgetForm, DeleteBudgetButton, EditBudgetButton } from "@/components/budget-forms";

export const metadata = { title: "Ngân sách" };

export default async function BudgetsPage() {
  const [{ budgets, totalSpent }, categories] = await Promise.all([
    getBudgets(),
    getCategories(),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-zinc-900">Ngân sách tháng này</h1>

      <CreateBudgetForm categories={categories} />

      <p className="text-sm text-zinc-500">
        Tổng chi tiêu tháng này:{" "}
        <span className="font-semibold text-zinc-800">
          {formatCurrency(totalSpent)}
        </span>
      </p>

      <div className="space-y-3">
        {budgets.map((budget) => {
          const over = budget.percent > 100;
          const near = budget.percent >= 80 && !over;
          return (
            <div
              key={budget.id}
              className="rounded-xl border border-zinc-100 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 font-medium text-zinc-900">
                  <span>{budget.category?.icon ?? "🎯"}</span>
                  {budget.category?.name ?? "Tổng ngân sách"}
                </p>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-zinc-500">
                    <span
                      className={`font-semibold ${
                        over
                          ? "text-red-600"
                          : near
                            ? "text-amber-600"
                            : "text-zinc-800"
                      }`}
                    >
                      {formatCurrency(budget.spent)}
                    </span>{" "}
                    / {formatCurrency(Number(budget.amount))}
                  </span>
                  <EditBudgetButton budget={budget} categories={categories} />
                  <DeleteBudgetButton id={budget.id} />
                </div>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-zinc-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    over
                      ? "bg-red-500"
                      : near
                        ? "bg-amber-400"
                        : "bg-emerald-500"
                  }`}
                  style={{ width: `${Math.min(budget.percent, 100)}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-zinc-400">
                {over
                  ? `Vượt ${formatCurrency(budget.spent - Number(budget.amount))}`
                  : `Còn ${formatCurrency(Number(budget.amount) - budget.spent)}`}
                {" • "}
                {Math.round(budget.percent)}%
              </p>
            </div>
          );
        })}
        {budgets.length === 0 && (
          <div className="rounded-xl border border-dashed border-zinc-200 bg-white p-8 text-center text-sm text-zinc-400">
            Chưa có ngân sách nào. Thêm ngân sách để theo dõi chi tiêu hàng
            tháng.
          </div>
        )}
      </div>
    </div>
  );
}