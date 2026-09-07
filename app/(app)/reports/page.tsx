import Link from "next/link";

import { PrintPdfButton } from "@/components/print-pdf-button";
import { requireUser } from "@/lib/auth";
import { computePeriodReport } from "@/lib/book";
import { formatMoney } from "@/lib/format";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ y?: string; m?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const now = new Date();
  const year = Number(params.y) || now.getFullYear();
  const month = Number(params.m) || now.getMonth() + 1;

  const report = await computePeriodReport(user.id, year, month);

  const prev = new Date(year, month - 2, 1);
  const next = new Date(year, month, 1);
  const isNextValid = next.getTime() <= new Date(year, now.getMonth(), 1).getTime();

  const netWorth = Number((report.totalAssetClosing - report.totalLiability).toFixed(2));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <h1 className="text-xl font-bold text-zinc-900">Báo cáo thu chi</h1>
        <div className="flex items-center gap-2">
          <Link
            href={`/reports?y=${prev.getFullYear()}&m=${prev.getMonth() + 1}`}
            className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-100"
          >
            ←
          </Link>
          <span className="min-w-28 text-center text-sm font-semibold text-zinc-800">
            Tháng {month}/{year}
          </span>
          {isNextValid ? (
            <Link
              href={`/reports?y=${next.getFullYear()}&m=${next.getMonth() + 1}`}
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-100"
            >
              →
            </Link>
          ) : (
            <span className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm text-zinc-300">
              →
            </span>
          )}
          <PrintPdfButton />
        </div>
      </div>

      {/* ====== Phần in ====== */}
      <div className="space-y-4 rounded-xl bg-white p-5 shadow-sm print:rounded-none print:p-0 print:shadow-none">
        <div className="border-b border-zinc-200 pb-3 text-center print:block">
          <h2 className="text-lg font-bold uppercase text-zinc-900">
            BÁO CÁO THU CHI KỲ {month}/{year}
          </h2>
          <p className="text-sm text-zinc-500">
            {user.name} — Lập ngày {now.toLocaleDateString("vi-VN")} lúc{" "}
            {now.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
          </p>
          <p
            className={`mt-1 inline-block rounded-full px-3 py-0.5 text-xs font-medium ${
              report.closed
                ? "bg-emerald-100 text-emerald-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            {report.closed ? "✅ Kỳ đã khoá sổ" : "⚠️ Kỳ chưa khoá sổ"}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 print:grid-cols-3">
          <div className="rounded-lg bg-emerald-50 p-3 text-center">
            <p className="text-xs text-zinc-500">Tổng thu</p>
            <p className="text-lg font-bold text-emerald-600 print:text-black">
              {formatMoney(report.totalIncome)}
            </p>
          </div>
          <div className="rounded-lg bg-red-50 p-3 text-center">
            <p className="text-xs text-zinc-500">Tổng chi</p>
            <p className="text-lg font-bold text-red-600 print:text-black">
              {formatMoney(report.totalExpense)}
            </p>
          </div>
          <div className="rounded-lg bg-zinc-100 p-3 text-center">
            <p className="text-xs text-zinc-500">Chênh lệch</p>
            <p
              className={`text-lg font-bold ${
                report.balance >= 0 ? "text-emerald-600" : "text-red-600"
              } print:text-black`}
            >
              {formatMoney(report.balance)}
            </p>
          </div>
        </div>

        <div className="print-break-avoid">
          <h3 className="mb-2 text-sm font-bold text-zinc-800">
            Chi tiết theo ví
          </h3>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-zinc-200 text-left text-xs uppercase text-zinc-500">
                <th className="py-2 pr-2">Ví</th>
                <th className="py-2 pr-2 text-right">Số dư đầu kỳ</th>
                <th className="py-2 pr-2 text-right">Thu</th>
                <th className="py-2 pr-2 text-right">Chi</th>
                <th className="py-2 pr-2 text-right">Số dư cuối kỳ</th>
              </tr>
            </thead>
            <tbody>
              {report.wallets.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-4 text-center text-zinc-400">
                    Chưa có ví nào.
                  </td>
                </tr>
              )}
              {report.wallets.map((w) => (
                <tr key={w.id} className="border-b border-zinc-100">
                  <td className="py-2 pr-2">
                    {w.name}
                    <span className="ml-1 text-xs text-zinc-400">
                      {w.assetType === "LIABILITY" ? "(nợ)" : w.isArchived ? "(đã lưu trữ)" : ""}
                    </span>
                  </td>
                  <td className="py-2 pr-2 text-right">{formatMoney(w.openingBalance)}</td>
                  <td className="py-2 pr-2 text-right text-emerald-600 print:text-black">
                    {formatMoney(w.income)}
                  </td>
                  <td className="py-2 pr-2 text-right text-red-600 print:text-black">
                    {formatMoney(w.expense)}
                  </td>
                  <td className="py-2 pr-2 text-right font-medium">
                    {formatMoney(w.closingBalance)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-semibold text-zinc-900">
                <td className="py-2 pr-2">Tổng cộng</td>
                <td className="py-2 pr-2 text-right">
                  {formatMoney(report.totalAssetOpening)}
                </td>
                <td className="py-2 pr-2 text-right">
                  {formatMoney(report.totalIncome)}
                </td>
                <td className="py-2 pr-2 text-right">
                  {formatMoney(report.totalExpense)}
                </td>
                <td className="py-2 pr-2 text-right">
                  {formatMoney(report.totalAssetClosing)}
                </td>
              </tr>
            </tfoot>
          </table>

          <div className="mt-3 flex flex-wrap gap-4 text-sm text-zinc-600">
            <span>
              Tổng tài sản cuối kỳ:{" "}
              <b className="text-zinc-900">{formatMoney(report.totalAssetClosing)}</b>
            </span>
            <span>
              Tổng nợ cuối kỳ:{" "}
              <b className="text-red-600">{formatMoney(report.totalLiability)}</b>
            </span>
            <span>
              Giá trị ròng (Net Worth):{" "}
              <b className="text-zinc-900">{formatMoney(netWorth)}</b>
            </span>
          </div>
        </div>

        <p className="hidden text-center text-xs text-zinc-400 print:block">
          Money Tracker — báo cáo tự động, tạo ngày {now.toLocaleDateString("vi-VN")}
        </p>
      </div>

      <p className="text-sm text-zinc-400 print:hidden">
        <b className="text-zinc-600">Mẹo:</b> nhấn{" "}
        <b className="text-zinc-600">In PDF</b> rồi chọn &quot;Save as PDF&quot;
        trong hộp thoại in; {report.closed ? "" : "nên "}
        <Link href="/bookkeeping" className="text-blue-600 hover:underline">
          khoá sổ
        </Link>{" "}
        kỳ này để báo cáo chính thức.
      </p>
    </div>
  );
}