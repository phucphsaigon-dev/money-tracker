"use client";

import { useActionState, useState } from "react";

import {
  contributeGoalAction,
  createGoalAction,
  deleteGoalAction,
  setGoalStatusAction,
  updateGoalAction,
} from "@/actions/goals";

export function CreateGoalForm() {
  const [state, formAction, pending] = useActionState(createGoalAction, null);
  return (
    <form
      action={formAction}
      className="flex flex-wrap items-end gap-2 rounded-xl bg-white p-4 shadow-sm"
    >
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Tên mục tiêu</label>
        <input
          name="name"
          type="text"
          required
          placeholder="VD: Quỹ du lịch"
          className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Số tiền mục tiêu</label>
        <input
          name="targetAmount"
          type="number"
          min="0"
          step="10000"
          required
          placeholder="5000000"
          className="w-32 rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Hạn (tuỳ chọn)</label>
        <input
          name="deadline"
          type="date"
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

export function EditGoalButton({
  goal,
}: {
  goal: { id: string; name: string; targetAmount: number };
}) {
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState(updateGoalAction, null);

  if (editing) {
    return (
      <form action={formAction} className="flex flex-col gap-2">
        <input type="hidden" name="id" value={goal.id} />
        <input
          name="name"
          type="text"
          defaultValue={goal.name}
          required
          className="rounded-lg border border-zinc-200 px-2 py-1 text-sm outline-none focus:border-zinc-400"
          placeholder="Tên mục tiêu"
        />
        <input
          name="targetAmount"
          type="number"
          min="0"
          step="10000"
          required
          defaultValue={goal.targetAmount}
          className="rounded-lg border border-zinc-200 px-2 py-1 text-sm outline-none focus:border-zinc-400"
          placeholder="Số tiền"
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

export function ContributeGoalForm({
  goal,
  wallets,
}: {
  goal: { id: string };
  wallets: { id: string; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(contributeGoalAction, null);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-medium text-white transition hover:bg-emerald-500"
      >
        + Nộp
      </button>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-2 rounded-lg bg-zinc-50 p-2">
      <input type="hidden" name="id" value={goal.id} />
      <select
        name="walletId"
        required
        className="rounded-lg border border-zinc-200 px-2 py-1 text-sm outline-none focus:border-zinc-400"
      >
        {wallets.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name}
          </option>
        ))}
      </select>
      <input
        name="amount"
        type="number"
        min="0"
        step="1000"
        required
        placeholder="Số tiền nộp"
        className="rounded-lg border border-zinc-200 px-2 py-1 text-sm outline-none focus:border-zinc-400"
      />
      {state?.error && <span className="text-xs text-red-500">{state.error}</span>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="flex-1 rounded-lg bg-emerald-600 px-2 py-1 text-xs font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
        >
          {pending ? "..." : "Nộp"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="rounded-lg border border-zinc-200 px-2 py-1 text-xs text-zinc-500"
        >
          Hủy
        </button>
      </div>
    </form>
  );
}

export function SetGoalStatusButton({
  id,
  status,
}: {
  id: string;
  status: "ACTIVE" | "ACHIEVED";
}) {
  const [, formAction, pending] = useActionState(setGoalStatusAction, null);
  const target = status === "ACHIEVED" ? "ACTIVE" : "ACHIEVED";
  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={target} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg border border-zinc-200 px-2 py-1 text-xs text-zinc-600 transition hover:bg-zinc-100"
      >
        {status === "ACHIEVED" ? "Mở lại" : "Hoàn thành"}
      </button>
    </form>
  );
}

export function DeleteGoalButton({ id }: { id: string }) {
  const [, formAction, pending] = useActionState(deleteGoalAction, null);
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
