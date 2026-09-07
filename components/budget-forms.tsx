"use client";

import { useActionState, useState } from "react";

import { createBudget, updateBudget, deleteBudget } from "@/actions/budgets";
import type { Category } from "@/generated/prisma/client";

export function CreateBudgetForm({
  categories,
}: {
  categories: Category[];
}) {
  const [state, formAction, pending] = useActionState(createBudget, null);

  return (
    <form
      action={formAction}
      className="flex flex-wrap items-end gap-2 rounded-xl bg-white p-4 shadow-sm"
    >
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Danh mục</label>
        <select
          name="categoryId"
          defaultValue=""
          className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
        >
          <option value="">-- Tổng ngân sách --</option>
          {categories
            .filter((c) => c.type === "EXPENSE")
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.icon} {c.name}
              </option>
            ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs text-zinc-500">
          Hạn mức tháng này
        </label>
        <input
          name="amount"
          type="number"
          min="0"
          step="10000"
          required
          placeholder="1000000"
          className="w-32 rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-zinc-900 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50"
      >
        {pending ? "..." : "Tạo"}
      </button>
      {state?.error && (
        <span className="text-xs text-red-500">{state.error}</span>
      )}
      {state?.success && (
        <span className="text-xs text-emerald-600">Đã tạo!</span>
      )}
    </form>
  );
}

export function EditBudgetButton({
  budget,
  categories,
}: {
  budget: { id: string; amount: number; categoryId: string | null };
  categories: Category[];
}) {
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState(updateBudget, null);

  if (editing) {
    return (
      <form action={formAction} className="flex flex-col gap-2">
        <input type="hidden" name="id" value={budget.id} />
        <select
          name="categoryId"
          defaultValue={budget.categoryId ?? ""}
          className="rounded-lg border border-zinc-200 px-2 py-1 text-sm outline-none focus:border-zinc-400"
        >
          <option value="">-- Tổng ngân sách --</option>
          {categories
            .filter((c) => c.type === "EXPENSE")
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.icon} {c.name}
              </option>
            ))}
        </select>
        <input
          name="amount"
          type="number"
          min="0"
          step="10000"
          required
          defaultValue={budget.amount}
          className="w-32 rounded-lg border border-zinc-200 px-2 py-1 text-sm outline-none focus:border-zinc-400"
        />
        {state?.error && (
          <span className="text-xs text-red-500">{state.error}</span>
        )}
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={pending}
            className="flex-1 rounded-lg bg-zinc-900 px-2 py-1 text-xs font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50"
          >
            {pending ? "..." : "Lưu"}
          </button>
          <button
            type="button"
            onClick={() => setEditing(false)}
            className="rounded-lg border border-zinc-200 px-2 py-1 text-xs text-zinc-500"
          >
            Hủy
          </button>
        </div>
      </form>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      className="rounded p-1 text-xs text-zinc-300 transition hover:bg-zinc-100 hover:text-zinc-600"
      title="Sửa"
    >
      ✏️
    </button>
  );
}

export function DeleteBudgetButton({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState(deleteBudget, null);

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
      {state?.error && (
        <span className="block text-xs text-red-500">{state.error}</span>
      )}
      {!state?.error && state?.success && (
        <span className="block text-xs text-emerald-600">Đã xóa</span>
      )}
    </form>
  );
}