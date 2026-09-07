import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-6">
      <main className="flex w-full max-w-lg flex-col items-center gap-8 rounded-2xl bg-white p-10 text-center shadow-sm">
        <span className="text-5xl">💰</span>
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">
            Money Tracker
          </h1>
          <p className="mt-2 text-zinc-600">
            Quản lý thu chi tài chính cá nhân. Ghi nhận giao dịch nhanh chóng,
            theo dõi ngân sách và hiểu rõ dòng tiền của bạn.
          </p>
        </div>
        <div className="flex w-full flex-col gap-3">
          <Link
            href="/register"
            className="rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700"
          >
            Tạo tài khoản
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
          >
            Đăng nhập
          </Link>
        </div>
      </main>
    </div>
  );
}