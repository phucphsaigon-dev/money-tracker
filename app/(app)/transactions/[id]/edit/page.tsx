import { notFound } from "next/navigation";

import { getTransaction, getWallets, getCategories } from "@/lib/data";
import { EditTransactionForm } from "@/components/edit-transaction-form";

export const metadata = { title: "Sửa giao dịch" };

export default async function EditTransactionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const transaction = await getTransaction(id);
  if (!transaction) notFound();
  if (transaction.type === "TRANSFER") notFound();

  // Đảm bảo các getter chạy cùng request, xử lý theo các trang còn lại
  const [wallets, categories] = await Promise.all([
    getWallets(),
    getCategories(),
  ]);

  return (
    <div className="mx-auto max-w-lg">
      <EditTransactionForm
        transaction={transaction}
        wallets={wallets}
        categories={categories}
      />
    </div>
  );
}