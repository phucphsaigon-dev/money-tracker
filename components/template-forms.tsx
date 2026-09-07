"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import {
  createTemplate,
  deleteTemplate,
  applyTemplate,
  updateTemplate,
} from "@/actions/templates";
import type { Category } from "@/generated/prisma/client";

type ActionState = { error?: string; success?: boolean } | null;

export function CreateTemplateForm({
  categories,
}: {
  categories: Category[];
}) {
  const [state, formAction, pending] = useActionState(createTemplate, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success && formRef.current) formRef.current.reset();
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="flex flex-wrap items-end gap-2 rounded-xl bg-white p-4 shadow-sm"
    >
      <div>
        <label className="mb-1 block text-xs text-zinc-500">
          Tên mẫu / text nhanh
        </label>
        <input
          name="name"
          required
          placeholder="Tiền thuê nhà 2tr"
          className="w-48 rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs text-zinc-500">
          Số tiền (không bắt buộc)
        </label>
        <input
          name="amount"
          type="number"
          min="0"
          placeholder="0"
          className="w-28 rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Danh mục</label>
        <select
          name="categoryId"
          className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
        >
          <option value="">-- Chưa chọn --</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs text-zinc-500">Ghi chú</label>
        <input
          name="note"
          placeholder="Ghi chú mặc định"
          className="w-40 rounded-lg border border-zinc-200 px-3 py-1.5 text-sm outline-none focus:border-zinc-400"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-zinc-900 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50"
      >
        {pending ? "..." : "Lưu mẫu"}
      </button>
      {state?.error && (
        <span className="text-xs text-red-500">{state.error}</span>
      )}
    </form>
  );
}

export function EditTemplateButton({
  template,
  categories,
}: {
  template: {
    id: string;
    name: string;
    amount: number;
    categoryId: string | null;
    note: string | null;
  };
  categories: Category[];
}) {
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState(updateTemplate, null);

  if (editing) {
    return (
      <form action={formAction} className="flex flex-col gap-2">
        <input type="hidden" name="id" value={template.id} />
        <input
          name="name"
          required
          defaultValue={template.name}
          placeholder="Tên mẫu"
          className="rounded-lg border border-zinc-200 px-2 py-1 text-sm outline-none focus:border-zinc-400"
        />
        <div className="flex gap-2">
          <input
            name="amount"
            type="number"
            min="0"
            defaultValue={template.amount > 0 ? template.amount : ""}
            placeholder="Số tiền"
            className="w-28 rounded-lg border border-zinc-200 px-2 py-1 text-sm outline-none focus:border-zinc-400"
          />
          <select
            name="categoryId"
            defaultValue={template.categoryId ?? ""}
            className="flex-1 rounded-lg border border-zinc-200 px-2 py-1 text-sm outline-none focus:border-zinc-400"
          >
            <option value="">-- Chưa chọn --</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.icon} {c.name}
              </option>
            ))}
          </select>
        </div>
        <input
          name="note"
          defaultValue={template.note ?? ""}
          placeholder="Ghi chú mặc định"
          className="rounded-lg border border-zinc-200 px-2 py-1 text-sm outline-none focus:border-zinc-400"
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

export function DeleteTemplateButton({ id }: { id: string }) {
  const [, formAction, pending] = useActionState(deleteTemplate, null);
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

export function ApplyTemplateButton({
  id,
  wallets,
}: {
  id: string;
  wallets: Array<{
    id: string;
    name: string;
    balance: number;
    creditLimit: number | null;
  }>;
}) {
  const [result, setResult] = useState<ActionState>(null);
  const [picking, setPicking] = useState(false);
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? "");
  const [pending, setPending] = useState(false);

  const run = async () => {
    setPending(true);
    const res = await applyTemplate(id, walletId);
    setResult(res);
    setPending(false);
    setPicking(false);
  };

  return (
    <div>
      {!picking ? (
        <button
          onClick={() => setPicking(true)}
          className="w-full rounded-lg bg-zinc-100 px-3 py-1.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-200"
        >
          ⚡ Dùng ngay
        </button>
      ) : (
        <div className="flex gap-2">
          <select
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
            className="flex-1 rounded-lg border border-zinc-200 px-2 py-1.5 text-sm outline-none"
          >
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
          <button
            onClick={run}
            disabled={pending}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            {pending ? "..." : "Tạo"}
          </button>
        </div>
      )}
      {result?.error && (
        <p className="mt-1 text-xs text-red-500">{result.error}</p>
      )}
      {result?.success && (
        <p className="mt-1 text-xs text-emerald-600">Đã tạo giao dịch!</p>
      )}
    </div>
  );
}