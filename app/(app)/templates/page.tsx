import { getTemplates, getWallets, getCategories } from "@/lib/data";
import { formatCurrency } from "@/lib/format";
import {
  CreateTemplateForm,
  DeleteTemplateButton,
  ApplyTemplateButton,
  EditTemplateButton,
} from "@/components/template-forms";

export const metadata = { title: "Mẫu nhanh" };

export default async function TemplatesPage() {
  const [templates, wallets, categories] = await Promise.all([
    getTemplates(),
    getWallets(),
    getCategories(),
  ]);

  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-zinc-900">Mẫu nhanh</h1>
      <p className="text-sm text-zinc-500">
        Lưu giao dịch lặp lại, mỗi lần dùng chỉ cần 1 cú click.
      </p>

      <CreateTemplateForm categories={categories} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {templates.map((t) => {
          const cat = t.categoryId ? categoryMap.get(t.categoryId) : null;
          return (
            <div
              key={t.id}
              className="rounded-xl border border-zinc-100 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-medium text-zinc-900">{t.name}</p>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    {cat ? `${cat.icon} ${cat.name}` : "Chưa gán danh mục"}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-zinc-700">
                    {Number(t.amount) > 0 ? formatCurrency(Number(t.amount)) : "Nhập số tiền nhanh"}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <EditTemplateButton template={t} categories={categories} />
                  <DeleteTemplateButton id={t.id} />
                </div>
              </div>
              <div className="mt-3">
                <ApplyTemplateButton id={t.id} wallets={wallets} />
              </div>
            </div>
          );
        })}
        {templates.length === 0 && (
          <p className="text-sm text-zinc-400">Chưa có mẫu nào.</p>
        )}
      </div>
    </div>
  );
}