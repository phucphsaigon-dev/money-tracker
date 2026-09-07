import { getCategories, getWallets } from "@/lib/data";
import { NewTransactionForm } from "@/components/new-transaction-form";

export const metadata = { title: "Thêm giao dịch" };

export default async function NewTransactionPage() {
  const [wallets, categories] = await Promise.all([getWallets(), getCategories()]);

  return <NewTransactionForm wallets={wallets} categories={categories} />;
}