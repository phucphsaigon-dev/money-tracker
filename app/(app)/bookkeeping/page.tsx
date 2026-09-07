import Link from "next/link";

import { CloseBookButton, OpenBookButton } from "@/components/bookkeeping-forms";
import { requireUser } from "@/lib/auth";
import { getClosure, monthEnd } from "@/lib/book";
import { db } from "@/lib/db";

function monthLabel(year: number, month: number) {
  return `Tháng ${month}/${year}`;
}

export default async function BookkeepingPage() {
  const user = await requireUser();

  // Tập các kỳ cần hiển thị: 6 tháng gần nhất + các kỳ đã khoá + các kỳ có giao dịch
  const [txDates, closures] = await Promise.all([
    db.transaction.findMany({
      where: { userId: user.id, deletedAt: null },
      select: { date: true },
    }),
    db.bookClosure.findMany({
      where: { userId: user.id },
      orderBy: [{ year: "desc" }, { month: "desc" }],
    }),
  ]);

  const months = new Set<string>();
  const now = new Date();
  for (let i = 0; i < 6; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.add(`${d.getFullYear()}-${d.getMonth() + 1}`);
  }
  for (const c of closures) months.add(`${c.year}-${c.month}`);
  for (const t of txDates) {
    months.add(`${t.date.getFullYear()}-${t.date.getMonth() + 1}`);
  }

  const list = Array.from(months)
    .map((key) => {
      const [y, m] = key.split("-").map(Number);
      return { year: y, month: m };
    })
    .sort((a, b) => b.year - a.year || b.month - a.month);

  const rows = await Promise.all(
    list.map(async ({ year, month }) => {
      const closure = await getClosure(user.id, year, month);
      return { year, month, closed: !!closure, closedAt: closure?.closedAt ?? null };
    })
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-zinc-900">Khoá sổ</h1>
        <p className="hidden text-sm text-zinc-500 sm:block">
          Kỳ đã khoá sẽ chặn sửa/xoá giao dịch (giống kế toán).
        </p>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {rows.map((row) => {
          const canClose = monthEnd(row.year, row.month).getTime() <= now.getTime();
          return (
            <div
              key={`${row.year}-${row.month}`}
              className={`rounded-xl border p-4 ${
                row.closed
                  ? "border-emerald-200 bg-emerald-50"
                  : "border-zinc-200 bg-white"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-zinc-900">
                    {monthLabel(row.year, row.month)}
                  </p>
                  <p
                    className={`text-xs ${row.closed ? "text-emerald-600" : "text-amber-600"}`}
                  >
                    {row.closed
                      ? `✅ Đã khoá sổ${
                          row.closedAt
                            ? ` (${row.closedAt.toLocaleDateString("vi-VN")})`
                            : ""
                        }`
                      : canClose
                        ? "Chưa khoá — giao dịch vẫn có thể sửa"
                        : "Chưa kết thúc kỳ"}
                  </p>
                  <Link
                    href={`/reports?y=${row.year}&m=${row.month}`}
                    className="mt-1 inline-block text-xs text-blue-600 hover:underline"
                  >
                    Xem báo cáo kỳ →
                  </Link>
                </div>
                <div>
                  {row.closed ? (
                    <OpenBookButton year={row.year} month={row.month} />
                  ) : (
                    <CloseBookButton
                      year={row.year}
                      month={row.month}
                      canClose={canClose}
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}