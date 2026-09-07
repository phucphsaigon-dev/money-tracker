"use client";

import { useActionState, useState } from "react";

import { createTransferAction } from "@/actions/transactions";

type WalletOption = { id: string; name: string };

export function TransferForm({ wallets }: { wallets: WalletOption[] }) {
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? "");
  const [toWalletId, setToWalletId] = useState(wallets[1]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [fee, setFee] = useState("");

  const [state, formAction, pending] = useActionState(
    createTransferAction,
    null
  );

  return (
    <div className="rounded-xl bg-white p-5 shadow-sm">
      <h2 className="font-semibold text-zinc-900">Chuyển tiền giữa các ví</h2>
      <form action={formAction} className="mt-3 grid gap-3 sm:grid-cols-4">
        {state?.error && (
          <div className="sm:col-span-4">
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {state.error}
            </p>
          </div>
        )}
        <select
          name="walletId"
          value={walletId}
          onChange={(e) => setWalletId(e.target.value)}
          className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-zinc-400"
        >
          {wallets.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
        <div className="flex items-center justify-center text-zinc-400">→</div>
        <select
          name="toWalletId"
          value={toWalletId}
          onChange={(e) => setToWalletId(e.target.value)}
          className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-zinc-400"
        >
          {wallets.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
        <div className="grid grid-cols-2 gap-2 sm:col-span-2 sm:grid-cols-4">
          <input
            name="amount"
            type="number"
            min="0"
            step="1000"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Số tiền"
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-zinc-400 sm:col-span-2"
          />
          <input
            name="fee"
            type="number"
            min="0"
            value={fee}
            onChange={(e) => setFee(e.target.value)}
            placeholder="Phí (nếu có)"
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-zinc-400"
          />
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50"
          >
            {pending ? "..." : "Chuyển"}
          </button>
        </div>
      </form>
      {state?.success && (
        <p className="mt-2 text-sm text-emerald-600">
          Chuyển tiền thành công!
        </p>
      )}
    </div>
  );
}