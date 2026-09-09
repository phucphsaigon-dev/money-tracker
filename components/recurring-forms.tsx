"use client";

import { useActionState, useState } from "react";

import {
  createRecurringAction,
  deleteRecurringAction,
  toggleRecurringAction,
} from "@/actions/recurring";
import type { Category } from "@/generated/prisma/client";

const FREQ_LABELS: Record<string, string> = {
  DAILY: "Hàng ngày",
  WEEKLY: "Hàng tuần",
  MONTHLY: "Hàng tháng",
  YEARLY: "Hàng năm",
};

export function CreateRecurringForm({
  wallets,
  categories,
}: {
  wallets: { id: string; name: string }[];
  categories: Category[];
}) {
  const [state, formAction, pending] = useActionState(createRecurringAction, null);
  const [type, setType] = useState("EXPENSE");
  const today = new Date().toISOString().slice(0, 10);

  return (
    <form
      action={formAction}
      className="flex flex-wrap items-end gap-2 rounded-xl bg-white p-4 shadow-sm"
    >
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Loại</label>
        <select
          name="type"
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
        >
          <option value="EXPENSE">Chi tiêu</option>
          <option value="INCOME">Thu nhập</option>
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Danh mục</label>
        <select
          name="categoryId"
          defaultValue=""
          className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
        >
          <option value="">-- Không chọn --</option>
          {categories
            .filter((c) => c.type === (type === "INCOME" ? "INCOME" : "EXPENSE"))
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.icon} {c.name}
              </option>
            ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Ví</label>
        <select
          name="walletId"
          required
          className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
        >
          {wallets.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Số tiền</label>
        <input
          name="amount"
          type="number"
          min="0"
          step="1000"
          required
          placeholder="100000"
          className="w-28 rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Chu kỳ</label>
        <select
          name="frequency"
          defaultValue="MONTHLY"
          className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
        >
          {Object.entries(FREQ_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Bắt đầu</label>
        <input
          name="nextRunDate"
          type="date"
          defaultValue={today}
          className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-zinc-900 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50"
      >
        {pending ? "..." : "Tạo"}
      </button>
      {state?.error && <span className="text-xs text-red-500">{state.error}</span>}
      {state?.success && (
        <span className="text-xs text-emerald-600">Đã tạo!</span>
      )}
    </form>
  );
}

export function ToggleRecurringButton({
  id,
  isActive,
}: {
  id: string;
  isActive: boolean;
}) {
  const [, formAction, pending] = useActionState(toggleRecurringAction, null);
  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="isActive" value={String(!isActive)} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg border border-zinc-200 px-2 py-1 text-xs text-zinc-600 transition hover:bg-zinc-100"
      >
        {isActive ? "Tạm dừng" : "Kích hoạt"}
      </button>
    </form>
  );
}

export function DeleteRecurringButton({ id }: { id: string }) {
  const [, formAction, pending] = useActionState(deleteRecurringAction, null);
  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        className="rounded p-1 text-xs text-zinc-300 transition hover:bg-red-50 hover:text-red-600"
      >
        {pending ? "..." : "✕"}
      </button>
    </form>
  );
}
