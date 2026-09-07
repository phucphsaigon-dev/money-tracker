"use client";

import { useActionState } from "react";

import { closeBookAction, openBookAction } from "@/actions/bookkeeping";

export function CloseBookButton({
  year,
  month,
  canClose,
}: {
  year: number;
  month: number;
  canClose: boolean;
}) {
  const [state, formAction, pending] = useActionState(closeBookAction, null);

  if (!canClose) {
    return (
      <span
        className="cursor-not-allowed text-xs text-zinc-400"
        title="Kỳ chưa kết thúc nên chưa thể khoá sổ"
      >
        Khoá muộn hơn
      </span>
    );
  }

  return (
    <form action={formAction} className="inline-flex items-center gap-2">
      <input type="hidden" name="year" value={year} />
      <input type="hidden" name="month" value={month} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-zinc-900 px-3 py-1 text-xs font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50"
      >
        {pending ? "..." : "🔒 Khoá sổ"}
      </button>
      {state?.error && (
        <span className="text-xs text-red-500">{state.error}</span>
      )}
      {!state?.error && state?.success && (
        <span className="text-xs text-emerald-600">Đã khoá!</span>
      )}
    </form>
  );
}

export function OpenBookButton({
  year,
  month,
}: {
  year: number;
  month: number;
}) {
  const [state, formAction, pending] = useActionState(openBookAction, null);

  return (
    <form action={formAction} className="inline-flex items-center gap-2">
      <input type="hidden" name="year" value={year} />
      <input type="hidden" name="month" value={month} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg border border-zinc-200 px-3 py-1 text-xs font-medium text-zinc-600 transition hover:border-amber-400 hover:text-amber-600 disabled:opacity-50"
        title="Mở khoá để được sửa/xoá giao dịch trong kỳ này"
      >
        {pending ? "..." : "🔓 Mở khoá"}
      </button>
      {state?.error && (
        <span className="text-xs text-red-500">{state.error}</span>
      )}
      {!state?.error && state?.success && (
        <span className="text-xs text-emerald-600">Đã mở khoá</span>
      )}
    </form>
  );
}