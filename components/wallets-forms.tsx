"use client";

import { useActionState, useState } from "react";

import {
  createWallet,
  archiveWallet,
  restoreWallet,
  updateWallet,
  deleteWallet,
} from "@/actions/wallets";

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

export function WalletActions({
  wallet,
}: {
  wallet: {
    id: string;
    name: string;
    walletType: string;
    isArchived: boolean;
    creditLimit: number | null;
  };
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <EditWalletForm
        wallet={wallet}
        onDone={() => setEditing(false)}
      />
    );
  }

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="rounded p-1 text-xs text-zinc-300 transition hover:bg-zinc-100 hover:text-zinc-600"
        title="Sửa"
      >
        ✏️
      </button>
      {wallet.isArchived ? (
        <RestoreWalletButton id={wallet.id} />
      ) : (
        <>
          <ArchiveWalletButton id={wallet.id} />
          <DeleteWalletButton id={wallet.id} />
        </>
      )}
    </div>
  );
}

function EditWalletForm({
  wallet,
  onDone,
}: {
  wallet: {
    id: string;
    name: string;
    walletType: string;
    creditLimit: number | null;
  };
  onDone: () => void;
}) {
  const [state, formAction, pending] = useActionState(updateWallet, null);
  const isCreditCard = wallet.walletType === "CREDIT_CARD";

  return (
    <form action={formAction} className="flex w-full flex-col gap-2">
      <input type="hidden" name="id" value={wallet.id} />
      <input
        name="name"
        required
        defaultValue={wallet.name}
        className="rounded-lg border border-zinc-200 px-2 py-1 text-sm outline-none focus:border-zinc-400"
      />
      {isCreditCard && (
        <input
          name="creditLimit"
          type="number"
          min="0"
          step="100000"
          defaultValue={wallet.creditLimit ?? ""}
          placeholder="Hạn mức thẻ"
          className="rounded-lg border border-zinc-200 px-2 py-1 text-sm outline-none focus:border-zinc-400"
        />
      )}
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
          onClick={onDone}
          className="rounded-lg border border-zinc-200 px-2 py-1 text-xs text-zinc-500"
        >
          Hủy
        </button>
      </div>
    </form>
  );
}

function RestoreWalletButton({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState(restoreWallet, null);

  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        className="rounded p-1 text-xs text-zinc-300 transition hover:bg-emerald-50 hover:text-emerald-600"
        title="Khôi phục"
      >
        {pending ? "..." : "↩️"}
      </button>
      {state?.success && (
        <span className="text-xs text-emerald-600">Đã khôi phục</span>
      )}
    </form>
  );
}

function DeleteWalletButton({ id }: { id: string }) {
  const [state, formAction, pending] = useActionState(deleteWallet, null);

  return (
    <form action={formAction}>
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        className="rounded p-1 text-xs text-zinc-300 transition hover:bg-red-50 hover:text-red-600"
        title="Xóa vĩnh viễn (cần ví cân bằng 0đ và không còn giao dịch)"
      >
        {pending ? "..." : "🗑"}
      </button>
      {state?.error && (
        <span className="block max-w-40 text-right text-xs text-red-500">
          {state.error}
        </span>
      )}
      {!state?.error && state?.success && (
        <span className="block max-w-40 text-right text-xs text-emerald-600">
          Đã xóa
        </span>
      )}
    </form>
  );
}