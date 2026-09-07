"use client";

import { useActionState } from "react";

import { createWallet, archiveWallet } from "@/actions/wallets";

export function CreateWalletForm() {
  const [state, formAction, pending] = useActionState(createWallet, null);

  return (
    <form
      action={formAction}
      className="flex flex-wrap items-end gap-2 rounded-xl bg-white p-4 shadow-sm"
    >
      <input type="hidden" name="currency" value="VND" />
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Tên ví</label>
        <input
          name="name"
          required
          placeholder="Ví momo"
          className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Loại ví</label>
        <select
          name="walletType"
          defaultValue="CASH"
          className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
        >
          <option value="CASH">Tiền mặt</option>
          <option value="BANK">Ngân hàng</option>
          <option value="E_WALLET">Ví điện tử</option>
          <option value="CREDIT_CARD">Thẻ tín dụng</option>
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Loại tài sản</label>
        <select
          name="assetType"
          defaultValue="ASSET"
          className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
        >
          <option value="ASSET">Tài sản</option>
          <option value="LIABILITY">Nợ</option>
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Số dư ban đầu</label>
        <input
          name="balance"
          type="number"
          min="0"
          step="10000"
          defaultValue="0"
          className="w-28 rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Hạn mức thẻ (nếu có)</label>
        <input
          name="creditLimit"
          type="number"
          min="0"
          step="100000"
          placeholder="Để trống nếu không"
          className="w-32 rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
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

export function ArchiveWalletButton({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState(archiveWallet, null);

  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        className="rounded p-1 text-xs text-zinc-300 transition hover:bg-orange-50 hover:text-orange-600"
        title="Lưu trữ (ẩn khỏi danh sách)"
      >
        {pending ? "..." : "🗃"}
      </button>
      {state?.success && (
        <span className="text-xs text-orange-600">Đã lưu trữ</span>
      )}
    </form>
  );
}