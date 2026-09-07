"use client";

import { useActionState } from "react";

import { deleteTransactionAction } from "@/actions/transactions";

export function DeleteTransactionButton({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState(
    deleteTransactionAction,
    null
  );

  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        title="Xóa"
        aria-label="Xóa giao dịch"
        className="rounded-lg p-2 text-zinc-300 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
      >
        {pending ? "..." : "✕"}
      </button>
      {state?.error && (
        <span className="block max-w-40 text-right text-xs text-red-500">
          {state.error}
        </span>
      )}
    </form>
  );
}