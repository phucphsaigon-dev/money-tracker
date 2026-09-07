"use client";

import { useActionState } from "react";

import { createCategory, deleteCategory } from "@/actions/categories";

export function CreateCategoryForm() {
  const [state, formAction, pending] = useActionState(createCategory, null);

  return (
    <form
      action={formAction}
      className="flex flex-wrap items-end gap-2 rounded-xl bg-white p-4 shadow-sm"
    >
      <input type="hidden" name="type" value="EXPENSE" />
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Tên</label>
        <input
          name="name"
          required
          placeholder="Ví dụ: Du lịch"
          className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Icon</label>
        <input
          name="icon"
          placeholder="🎯"
          defaultValue="🎯"
          className="w-12 rounded-lg border border-zinc-200 px-2 py-1.5 text-center text-sm outline-none focus:border-zinc-400"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Màu</label>
        <input
          name="color"
          type="color"
          defaultValue="#3b82f6"
          className="h-8 w-10 rounded border border-zinc-200"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-zinc-900 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50"
      >
        {pending ? "..." : "Thêm"}
      </button>
      {state?.error && (
        <span className="text-xs text-red-500">{state.error}</span>
      )}
      {state?.success && (
        <span className="text-xs text-emerald-600">Đã thêm!</span>
      )}
    </form>
  );
}

export function DeleteCategoryButton({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState(deleteCategory, null);

  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        className="rounded p-1 text-xs text-zinc-300 transition hover:bg-red-50 hover:text-red-600"
        title="Xóa"
      >
        {pending ? "..." : "✕"}
      </button>
      {state?.error && (
        <span className="block max-w-48 text-right text-xs text-red-500">
          {state.error}
        </span>
      )}
    </form>
  );
}