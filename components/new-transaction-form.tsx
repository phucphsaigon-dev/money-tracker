"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { createTransactionAction } from "@/actions/transactions";
import { parseQuickInput } from "@/lib/parser";
import type { Category, Wallet } from "@/generated/prisma/client";

type ClientWallet = Omit<Wallet, "balance" | "creditLimit"> & {
  balance: number;
  creditLimit: number | null;
};

export function NewTransactionForm({
  wallets,
  categories,
}: {
  wallets: ClientWallet[];
  categories: Category[];
}) {
  const [type, setType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const [quick, setQuick] = useState("");
  const [amountOverride, setAmountOverride] = useState<string | null>(null);
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? "");
  const [categoryOverride, setCategoryOverride] = useState<string | null>(null);
  const [noteOverride, setNoteOverride] = useState<string | null>(null);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const router = useRouter();

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  // Gợi ý tự động từ nhập nhanh (ưu tiên giá trị người dùng đã tự sửa)
  const parsed = quick.trim() ? parseQuickInput(quick) : null;
  const amount = amountOverride ?? (parsed?.amount ? String(parsed.amount) : "");
  const note = noteOverride ?? parsed?.note ?? "";
  const suggestedCategory =
    parsed?.suggestedCategory
      ? categories.find(
          (c) => c.type === type && c.name === parsed.suggestedCategory
        )
      : null;
  const categoryId = categoryOverride ?? suggestedCategory?.id ?? "";

  const [state, formAction, pending] = useActionState(
    createTransactionAction,
    null
  );

  useEffect(() => {
    if (state?.success) router.push("/transactions");
  }, [state, router]);

  return (
    <div className="mx-auto max-w-lg space-y-4 rounded-xl bg-white p-5 shadow-sm">
      <h1 className="text-lg font-bold text-zinc-900">Thêm giao dịch</h1>

      {state?.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {state.error}
        </p>
      )}

      <form action={formAction} className="space-y-4">
        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="walletId" value={walletId} />
        <input type="hidden" name="categoryId" value={categoryId} />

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
            Nhập nhanh (tùy chọn)
          </label>
          <input
            name="input"
            value={quick}
            onChange={(e) => setQuick(e.target.value)}
            placeholder="35k cà phê"
            className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-zinc-400"
          />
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
            value={amount}
            onChange={(e) => setAmountOverride(e.target.value)}
            placeholder="35000"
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
              onChange={(e) => setCategoryOverride(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-zinc-400"
            >
              <option value="">-- Chưa chọn --</option>
              {filteredCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.name}
                </option>
              ))}
            </select>
            {type === "EXPENSE" && filteredCategories.length === 0 && (
              <p className="mt-1 text-xs text-zinc-400">
                Chưa có danh mục chi.
              </p>
            )}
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
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-zinc-400"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-500">
              Ghi chú
            </label>
            <input
              name="note"
              value={note}
              onChange={(e) => setNoteOverride(e.target.value)}
              placeholder="Cà phê với đồng nghiệp"
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-zinc-400"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50"
        >
          {pending ? "Đang lưu..." : "Lưu giao dịch"}
        </button>
      </form>
    </div>
  );
}