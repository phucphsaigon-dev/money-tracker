"use client";

import Link from "next/link";
import { useActionState } from "react";

import { register } from "@/actions/auth";

const initialState: Awaited<ReturnType<typeof register>> = undefined;

export default function RegisterPage() {
  const [state, action, pending] = useActionState(register, initialState);

  return (
    <div className="flex flex-1 items-center justify-center bg-zinc-50 px-6 py-16">
      <div className="w-full max-w-sm">
        <h1 className="text-center text-2xl font-bold text-zinc-900">
          Tạo tài khoản
        </h1>
        <p className="mt-1 text-center text-sm text-zinc-500">
          Bắt đầu quản lý tài chính của bạn
        </p>

        <form action={action} className="mt-8 space-y-4">
          {state?.message && (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
              {state.message}
            </p>
          )}
          <div>
            <label
              htmlFor="name"
              className="block text-sm font-medium text-zinc-700"
            >
              Tên của bạn
            </label>
            <input
              id="name"
              name="name"
              type="text"
              placeholder="Nguyễn Văn A"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
            />
            {state?.errors?.name && (
              <p className="mt-1 text-sm text-red-600">
                {state.errors.name[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-zinc-700"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
            />
            {state?.errors?.email && (
              <p className="mt-1 text-sm text-red-600">
                {state.errors.email[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-zinc-700"
            >
              Mật khẩu
            </label>
            <input
              id="password"
              name="password"
              type="password"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
            />
            {state?.errors?.password && (
              <ul className="mt-1 list-inside space-y-0.5 text-sm text-red-600">
                {(state.errors.password ?? []).map((error) => (
                  <li key={error}>- {error}</li>
                ))}
              </ul>
            )}
          </div>

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50"
          >
            {pending ? "Đang xử lý..." : "Đăng ký"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-500">
          Đã có tài khoản?{" "}
          <Link href="/login" className="font-medium text-zinc-900">
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}