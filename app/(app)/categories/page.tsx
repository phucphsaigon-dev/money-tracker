import { getCategories } from "@/lib/data";
import { CreateCategoryForm, DeleteCategoryButton } from "@/components/categories-forms";

export const metadata = { title: "Danh mục" };

export default async function CategoriesPage() {
  const categories = await getCategories();

  const incomeCategories = categories.filter((c) => c.type === "INCOME");
  const expenseCategories = categories.filter((c) => c.type === "EXPENSE");

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-zinc-900">Danh mục</h1>

      <CreateCategoryForm />

      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-zinc-600">Danh mục chi</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {expenseCategories.map((c) => (
            <div
              key={c.id}
              className="flex items-center gap-3 rounded-xl border border-zinc-100 bg-white px-4 py-3"
            >
              <span className="text-xl" style={{ color: c.color ?? undefined }}>
                {c.icon}
              </span>
              <span className="flex-1 text-sm font-medium text-zinc-800">
                {c.name}
              </span>
              {c.isDefault ? (
                <span className="text-xs text-zinc-300">mặc định</span>
              ) : (
                <DeleteCategoryButton id={c.id} />
              )}
            </div>
          ))}
          {expenseCategories.length === 0 && (
            <p className="text-sm text-zinc-400">Chưa có danh mục.</p>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-zinc-600">Danh mục thu</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {incomeCategories.map((c) => (
            <div
              key={c.id}
              className="flex items-center gap-3 rounded-xl border border-zinc-100 bg-white px-4 py-3"
            >
              <span className="text-xl" style={{ color: c.color ?? undefined }}>
                {c.icon}
              </span>
              <span className="flex-1 text-sm font-medium text-zinc-800">
                {c.name}
              </span>
              {c.isDefault ? (
                <span className="text-xs text-zinc-300">mặc định</span>
              ) : (
                <DeleteCategoryButton id={c.id} />
              )}
            </div>
          ))}
          {incomeCategories.length === 0 && (
            <p className="text-sm text-zinc-400">Chưa có danh mục.</p>
          )}
        </div>
      </section>
    </div>
  );
}