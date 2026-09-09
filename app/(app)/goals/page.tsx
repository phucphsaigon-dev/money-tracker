import { getGoals, getWallets } from "@/lib/data";
import { formatCurrency, formatShortDate } from "@/lib/format";
import {
  ContributeGoalForm,
  CreateGoalForm,
  DeleteGoalButton,
  EditGoalButton,
  SetGoalStatusButton,
} from "@/components/goal-forms";

export const metadata = { title: "Mục tiêu" };

export default async function GoalsPage() {
  const [goals, wallets] = await Promise.all([getGoals(), getWallets()]);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-zinc-900">Mục tiêu tiết kiệm</h1>

      <CreateGoalForm />

      {goals.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-200 bg-white p-8 text-center text-sm text-zinc-400">
          Chưa có mục tiêu nào. Tạo mục tiêu tiết kiệm để theo dõi tiến độ.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {goals.map((g) => {
            const achieved = g.status === "ACHIEVED";
            const remaining = Math.max(0, g.targetAmount - g.currentAmount);
            return (
              <div
                key={g.id}
                className={`rounded-xl border border-zinc-100 bg-white p-5 shadow-sm ${
                  achieved ? "border-emerald-200 bg-emerald-50/40" : ""
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="flex items-center gap-2 font-medium text-zinc-900">
                      {g.name}
                      {achieved && <span className="text-emerald-600">🎉</span>}
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      {g.deadline
                        ? `Hạn: ${formatShortDate(g.deadline)}`
                        : "Không hạn"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <EditGoalButton goal={g} />
                    <DeleteGoalButton id={g.id} />
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="font-semibold text-zinc-900">
                      {formatCurrency(g.currentAmount)}
                    </span>
                    <span className="text-zinc-400">
                      / {formatCurrency(g.targetAmount)} • {Math.round(g.percent)}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        achieved ? "bg-emerald-500" : "bg-zinc-900"
                      }`}
                      style={{ width: `${g.percent}%` }}
                    />
                  </div>
                  {!achieved && (
                    <p className="mt-1 text-xs text-zinc-400">
                      Còn {formatCurrency(remaining)} nữa
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <ContributeGoalForm
                    goal={{ id: g.id }}
                    wallets={wallets.map((w) => ({ id: w.id, name: w.name }))}
                  />
                  <SetGoalStatusButton id={g.id} status={g.status} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
