import { getWallets } from "@/lib/data";
import { formatCurrency } from "@/lib/format";
import {
  CreateWalletForm,
  ArchiveWalletButton,
} from "@/components/wallets-forms";
import { TransferForm } from "@/components/transfer-form";

export const metadata = { title: "Ví" };

export default async function WalletsPage() {
  const wallets = await getWallets();

  const assetWallets = wallets.filter((w) => w.assetType === "ASSET");
  const liabilityWallets = wallets.filter((w) => w.assetType === "LIABILITY");
  const activeWallets = wallets.filter((w) => !w.isArchived);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-zinc-900">Ví</h1>

      <CreateWalletForm />

      {activeWallets.length >= 2 && (
        <TransferForm wallets={activeWallets} />
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {wallets.map((w) => (
          <div
            key={w.id}
            className={`rounded-xl border bg-white p-4 shadow-sm ${
              w.isArchived ? "border-zinc-100 opacity-60" : "border-zinc-100"
            }`}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium text-zinc-900">{w.name}</p>
                <p className="text-xs text-zinc-400">
                  {w.walletType === "CREDIT_CARD"
                    ? "💳 Thẻ tín dụng"
                    : w.walletType === "BANK"
                      ? "🏦 Ngân hàng"
                      : w.walletType === "E_WALLET"
                        ? "📱 Ví điện tử"
                        : "👛 Tiền mặt"}{" "}
                  • {w.currency}
                </p>
              </div>
              {!w.isArchived && <ArchiveWalletButton id={w.id} />}
            </div>
            <p
              className={`mt-3 text-xl font-bold ${
                w.assetType === "LIABILITY"
                  ? "text-red-600"
                  : Number(w.balance) >= 0
                    ? "text-emerald-600"
                    : "text-red-600"
              }`}
            >
              {w.assetType === "LIABILITY"
                ? `-${formatCurrency(w.balance)}`
                : formatCurrency(w.balance)}
            </p>
            {w.walletType === "CREDIT_CARD" && w.creditLimit !== null && (
              <p className="mt-1 text-xs text-zinc-400">
                Hạn mức: {formatCurrency(w.creditLimit)}
              </p>
            )}
          </div>
        ))}
        {wallets.length === 0 && (
          <p className="text-sm text-zinc-400">
            Chưa có ví nào. Thêm ví đầu tiên của bạn!
          </p>
        )}
      </div>

      <div className="rounded-xl bg-neutral-900 p-5 text-white shadow-sm">
        <p className="text-sm text-neutral-400">Tổng tài sản</p>
        <p className="text-2xl font-bold text-emerald-400">
          {formatCurrency(
            assetWallets.reduce((s, w) => s + Number(w.balance), 0)
          )}
        </p>
      </div>
      {liabilityWallets.length > 0 && (
        <div className="rounded-xl bg-neutral-900 p-5 text-white shadow-sm">
          <p className="text-sm text-neutral-400">Tổng dư nợ</p>
          <p className="text-2xl font-bold text-red-400">
            {formatCurrency(
              liabilityWallets.reduce((s, w) => s + Number(w.balance), 0)
            )}
          </p>
        </div>
      )}
    </div>
  );
}