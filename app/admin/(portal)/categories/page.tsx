import Image from "next/image";
import { db } from "@/lib/db";
import { PageHead, Panel } from "@/components/admin/ui";
import SimpleForm from "@/components/admin/SimpleForm";
import { DeleteButton } from "@/components/admin/Buttons";
import { deleteCategory, saveCategory } from "@/app/admin/actions";
import { isActive } from "@/lib/variants";

export default async function Categories() {
  const [cats, products] = await Promise.all([db.all("categories"), db.all("products")]);
  const count = (slug: string, aud: string) => products.filter((p) => p.categorySlug === slug && p.audience === aud).length;
  const live = (slug: string, aud: string) => products.filter((p) => p.categorySlug === slug && p.audience === aud && isActive(p)).length;
  return (
    <div className="space-y-6">
      <PageHead title="Categories" sub="A category appears in the website menu and category buttons once it has at least one product." />
      <Panel title="Add category">
        <SimpleForm action={saveCategory} submit="Add category" className="grid gap-3 sm:grid-cols-4">
          <input name="name" required placeholder="Category name" className="input" />
          <select name="audience" className="input"><option value="ladies">Ladies</option><option value="kids">Kids</option></select>
          <input name="sort" type="number" placeholder="Order (optional)" className="input" />
          <input name="image" type="file" accept="image/*" className="input py-2 text-xs" />
        </SimpleForm>
      </Panel>
      {(["ladies", "kids"] as const).map((aud) => (
        <Panel key={aud} title={aud === "ladies" ? "Ladies" : "Kids"}>
          <div className="grid gap-3 md:grid-cols-2">
            {cats.filter((c) => c.audience === aud).sort((a, b) => a.sort - b.sort).map((c) => (
              <details key={c.id} className="rounded-xl border border-lilac-100 p-3">
                <summary className="flex cursor-pointer list-none items-center gap-3">
                  <div className="relative size-10 overflow-hidden rounded-full bg-lilac-50">{c.image && <Image src={c.image} alt="" fill sizes="40px" className="object-cover" />}</div>
                  <span className="flex-1 font-medium">{c.name}</span>
                  {live(c.slug, aud) > 0 ? (
                    <span className="text-xs text-plum-900/50">{count(c.slug, aud)} products</span>
                  ) : (
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200" title="Categories show on the website once they have at least one active product">
                      {count(c.slug, aud)} products · hidden on website
                    </span>
                  )}
                </summary>
                {live(c.slug, aud) === 0 && (
                  <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    This category is saved, but customers won&apos;t see it until it has an active product. Add one in <b>Add New Product</b> (choose <b>{c.name}</b> as the subcategory), or move a product here from <b>Manage Products → Edit</b>.
                  </p>
                )}
                <SimpleForm action={saveCategory} className="mt-3 grid gap-2 sm:grid-cols-3">
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="audience" value={c.audience} />
                  <input name="name" defaultValue={c.name} className="input" />
                  <input name="sort" type="number" defaultValue={c.sort} className="input" />
                  <input name="image" type="file" accept="image/*" className="input py-2 text-xs" />
                </SimpleForm>
                <div className="mt-2"><DeleteButton action={deleteCategory.bind(null, c.id)} label={`Delete category "${c.name}"?`} /></div>
              </details>
            ))}
          </div>
        </Panel>
      ))}
    </div>
  );
}
