import Link from "next/link";

import { logout } from "@/actions/auth";
import { requireUser } from "@/lib/auth";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Tổng quan", icon: "📊" },
  { href: "/transactions", label: "Giao dịch", icon: "💸" },
  { href: "/categories", label: "Danh mục", icon: "🏷️" },
  { href: "/wallets", label: "Ví", icon: "👛" },
  { href: "/budgets", label: "Ngân sách", icon: "🎯" },
  { href: "/recurring", label: "Định kỳ", icon: "🔁" },
  { href: "/goals", label: "Mục tiêu", icon: "🏆" },
  { href: "/templates", label: "Mẫu nhanh", icon: "⚡" },
  { href: "/reports", label: "Báo cáo", icon: "📄" },
  { href: "/bookkeeping", label: "Khoá sổ", icon: "🔒" },
];

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 lg:flex-row">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-zinc-200 bg-white p-4 lg:flex">
        <Link href="/dashboard" className="flex items-center gap-2 px-2 py-2">
          <span className="text-2xl">💰</span>
          <span className="text-lg font-bold text-zinc-900">
            Money Tracker
          </span>
        </Link>
        <nav className="mt-6 flex flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900"
            >
              <span>{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto border-t border-zinc-200 pt-4">
          <p className="truncate px-2 text-sm font-medium text-zinc-700">
            {user.name}
          </p>
          <p className="truncate px-2 text-xs text-zinc-400">{user.email}</p>
          <form action={logout}>
            <button
              type="submit"
              className="mt-3 w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-zinc-600 transition hover:bg-red-50 hover:text-red-600"
            >
              Đăng xuất
            </button>
          </form>
        </div>
      </aside>

      <main className="flex-1 px-4 pb-20 pt-6 sm:px-6 lg:px-8 lg:pb-8">
        {children}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-around border-t border-zinc-200 bg-white py-2 lg:hidden">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-medium text-zinc-500"
          >
            <span className="text-lg">{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}