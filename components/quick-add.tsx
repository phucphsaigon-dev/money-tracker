"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { createTransactionAction } from "@/actions/transactions";
import { parseQuickInput } from "@/lib/parser";
import type { Category } from "@/generated/prisma/client";

export type WalletOption = {
  id: string;
  name: string;
};

export function QuickAddForm({
  wallets,
  categories,
}: {
  wallets: WalletOption[];
  categories: Category[];
}) {
  const [input, setInput] = useState("");
  const [type, setType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? "");
  const router = useRouter();

  type ActionResult = { error?: string; success?: boolean } | null;

  const [state, formAction] = useActionState<ActionResult, FormData>(
    createTransactionAction,
    null
  );
  const [isPending, startTransition] = useTransition();

  const parsed = parseQuickInput(input);
  const suggested =
    parsed.suggestedCategory
      ? categories.find(
          (c) => c.type === type && c.name === parsed.suggestedCategory
        )
      : null;

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      await formAction(formData);
      setInput("");
      router.refresh();
    });
  }

  return (
    <div className="rounded-xl bg-white p-5 shadow-sm">
      <h2 className="font-semibold text-zinc-900">Nhập nhanh giao dịch</h2>
      <p className="mt-1 text-xs text-zinc-400">
        Ví dụ:{" "}
        <code className="rounded bg-zinc-100 px-1">35k cà phê</code> •{" "}
        <code className="rounded bg-zinc-100 px-1">2tr tiền thuê nhà</code> •{" "}
        <code className="rounded bg-zinc-100 px-1">1m5 lương</code>
      </p>

      {suggested && (
        <p className="mt-2 text-xs text-emerald-600">
          Nhận diện: {parsed.amount !== null ? formatPreview(parsed.amount) : ""}{" "}
          → danh mục <strong>{suggested.icon} {suggested.name}</strong>
        </p>
      )}

      <form action={handleSubmit} className="mt-3 space-y-3">
        {state?.error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {state.error}
          </p>
        )}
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
            Chi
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
            Thu
          </button>
        </div>

        <input type="hidden" name="type" value={type} />
        <input type="hidden" name="walletId" value={walletId} />
        <input type="hidden" name="categoryId" value={suggested?.id ?? ""} />

        <input
          name="input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="35k cà phê"
          className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-zinc-400"
        />

        <div className="flex gap-2">
          <select
            name="walletId"
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
            className="flex-1 rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-zinc-400"
          >
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={isPending}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50"
          >
            {isPending ? "Đang lưu..." : "Lưu"}
          </button>
        </div>
      </form>

      <div className="mt-4 flex justify-between border-t border-zinc-100 pt-3 text-xs text-zinc-400">
        <span>Nhập nhanh 1 dòng, hệ thống tự gợi ý danh mục</span>
        <Link
          href="/transactions/new"
          className="font-medium text-zinc-700 hover:text-zinc-900"
        >
          Biểu mẫu đầy đủ →
        </Link>
      </div>
    </div>
  );
}

function formatPreview(amount: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(amount);
}