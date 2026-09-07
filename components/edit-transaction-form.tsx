"use client";

import { useActionState, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { updateTransactionAction } from "@/actions/transactions";
import type { Category } from "@/generated/prisma/client";
import type { TransactionType } from "@/lib/transactions";

type EditTransactionData = {
  id: string;
  type: TransactionType;
  amount: number;
  walletId: string;
  categoryId: string | null;
  date: Date;
  note: string | null;
};

type ClientWallet = {
  id: string;
  name: string;
  balance: number;
  creditLimit: number | null;
};

export function EditTransactionForm({
  transaction,
  wallets,
  categories,
}: {
  transaction: EditTransactionData;
  wallets: ClientWallet[];
  categories: Category[];
}) {
  const router = useRouter();
  const [type, setType] = useState<"INCOME" | "EXPENSE">(
    transaction.type === "INCOME" ? "INCOME" : "EXPENSE"
  );
  const [walletId, setWalletId] = useState(transaction.walletId);
  const [categoryId, setCategoryId] = useState(transaction.categoryId ?? "");

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  const [state, formAction, pending] = useActionState(
    updateTransactionAction,
    null
  );

  return (
    <div className="mx-auto max-w-lg space-y-4 rounded-xl bg-white p-5 shadow-sm">
      <h1 className="text-lg font-bold text-zinc-900">Sửa giao dịch</h1>

      {state?.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {state.error}
        </p>
      )}

      <form action={formAction} className="space-y-4">
        <input type="hidden" name="id" value={transaction.id} />
        <input type="hidden" name="type" value={type} />

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setType("EXPENSE")}
            className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition ${
              type === "EXPENSE"
                ? "border-red-200 bg-red-50 text-red-600"
                : "border-zinc-200 text-zinc-500"
            }`}
          >
            Chi tiêu
          </button>
          <button
            type="button"
            onClick={() => setType("INCOME")}
            className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition ${
              type === "INCOME"
                ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                : "border-zinc-200 text-zinc-500"
            }`}
          >
            Thu nhập
          </button>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-500">
            Số tiền
          </label>
          <input
            name="amount"
            type="number"
            min="0"
            step="1000"
            defaultValue={transaction.amount}
            required
            className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-zinc-400"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">
              Ví
            </label>
            <select
              name="walletId"
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-zinc-400"
            >
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">
              Danh mục
            </label>
            <select
              name="categoryId"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-zinc-400"
            >
              <option value="">-- Chưa chọn --</option>
              {filteredCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">
              Ngày
            </label>
            <input
              type="date"
              name="date"
              defaultValue={transaction.date.toISOString().slice(0, 10)}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-zinc-400"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">
              Ghi chú
            </label>
            <input
              name="note"
              defaultValue={transaction.note ?? ""}
              placeholder="Ghi chú"
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-zinc-400"
            />
          </div>
        </div>

        {state?.success && (
          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-600">
            Đã lưu thay đổi.
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => router.push("/transactions")}
            className="flex-1 rounded-lg border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-600 transition hover:bg-zinc-50"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={pending}
            className="flex-1 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50"
          >
            {pending ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </div>
      </form>
    </div>
  );
}