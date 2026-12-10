import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, FileSpreadsheet, Plus, Search } from "lucide-react";
import { db } from "@/lib/db";
import { inr, productImage, totalStock } from "@/lib/format";
import { audienceLabel, audiencePath } from "@/lib/site";
import { stockLevel } from "@/lib/variants";
import { PageHead } from "@/components/admin/ui";
import ProductRowActions from "@/components/admin/ProductRowActions";

export const metadata: Metadata = { title: "Manage Products" };

type SP = { q?: string; aud?: string; cat?: string; group?: string; status?: string; stock?: string; saved?: string; new?: string };

export default async function ProductsAdmin({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const [products, cats] = await Promise.all([db.all("products"), db.all("categories")]);
  const q = (sp.q ?? "").trim().toLowerCase();
  const list = products
    .filter((p) => !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
    .filter((p) => !sp.aud || p.audience === sp.aud)
    .filter((p) => !sp.cat || p.categorySlug === sp.cat)
    .filter((p) => !sp.group || p.categorySlug.includes(sp.group.toLowerCase())) // e.g. all kurti subcategories
    .filter((p) => !sp.status || p.status === sp.status)
    .filter((p) => !sp.stock || stockLevel(p) === sp.stock)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const cat = (p: { audience: string; categorySlug: string }) => cats.find((c) => c.slug === p.categorySlug && c.audience === p.audience);
  const saved = sp.saved ? products.find((p) => p.id === sp.saved) : null;
  const subcats = cats.filter((c) => !sp.aud || c.audience === sp.aud).sort((a, b) => a.audience.localeCompare(b.audience) || a.sort - b.sort);
  const filtered = !!(q || sp.aud || sp.cat || sp.group || sp.status || sp.stock);

  return (
    <div>
      <PageHead
        title="Manage Products"
        sub={`${products.length} products · ${products.filter((p) => p.status === "active").length} active on the website`}
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/products/bulk" className="btn-outline py-2"><FileSpreadsheet className="size-4" /> Bulk upload</Link>
            <Link href="/admin/products/new" className="btn-primary py-2"><Plus className="size-4" /> Add New Product</Link>
          </div>
        }
      />

      {saved && (
        <div role="status" className="mb-5 flex flex-col gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-900 sm:flex-row sm:items-center">
          <CheckCircle2 className="size-5 shrink-0 text-green-600" />
          <p className="min-w-0 sm:flex-1">
            {saved.status === "active" ? (
              <><b>{saved.name}</b> is {sp.new ? "published and live" : "updated"} on your website under <b>{audienceLabel[saved.audience]} › {cat(saved)?.name ?? saved.categorySlug}</b>.</>
            ) : (
              <><b>{saved.name}</b> is saved as <b>Inactive</b> – customers can&apos;t see it until you activate it.</>
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/product/${saved.slug}`} target="_blank" className="btn bg-green-600 px-4 py-2 text-white hover:bg-green-700">View on website</Link>
            {saved.status === "active" && <Link href={`${audiencePath[saved.audience]}/${saved.categorySlug}`} target="_blank" className="btn border border-green-300 px-4 py-2 hover:bg-green-100">See category</Link>}
          </div>
        </div>
      )}

      <form className="mb-5 grid gap-2 rounded-2xl border border-lilac-100 bg-white p-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1.3fr_1fr_1fr_auto]">
        <label className="relative">
          <span className="sr-only">Search by name or product code</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-plum-900/40" />
          <input name="q" defaultValue={sp.q} placeholder="Search name or product code…" className="input pl-9" />
        </label>
        <select name="aud" defaultValue={sp.aud ?? ""} className="input" aria-label="Category"><option value="">All categories</option><option value="ladies">Ladies Wear</option><option value="kids">Kids Wear</option></select>
        <select name="cat" defaultValue={sp.cat ?? ""} className="input" aria-label="Subcategory">
          <option value="">All subcategories</option>
          {subcats.map((c) => <option key={c.id} value={c.slug}>{c.name}{sp.aud ? "" : ` (${c.audience === "kids" ? "Kids" : "Ladies"})`}</option>)}
        </select>
        <select name="status" defaultValue={sp.status ?? ""} className="input" aria-label="Status"><option value="">Active & inactive</option><option value="active">Active only</option><option value="inactive">Inactive only</option></select>
        {sp.group && <input type="hidden" name="group" value={sp.group} />}
        <select name="stock" defaultValue={sp.stock ?? ""} className="input" aria-label="Stock"><option value="">Any stock</option><option value="out">Out of stock</option><option value="low">Low stock</option><option value="ok">In stock</option></select>
        <div className="flex gap-2">
          <button className="btn-primary flex-1 py-2">Apply</button>
          {filtered && <Link href="/admin/products" className="btn-ghost py-2">Clear</Link>}
        </div>
      </form>

      <p className="mb-3 text-sm text-plum-900/60">{filtered ? `${list.length} matching product${list.length === 1 ? "" : "s"}` : "Most recently updated first"}</p>

      {list.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-lilac-300 bg-white p-10 text-center text-sm text-plum-900/70">
          No products found. <Link href="/admin/products/new" className="font-medium text-plum-700 underline">Add a new product</Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {list.map((p) => {
            const st = totalStock(p.stock);
            const level = stockLevel(p);
            return (
              <li key={p.id} className={`flex flex-col gap-4 rounded-2xl border bg-white p-3 sm:flex-row sm:items-center sm:p-4 ${p.status === "inactive" ? "border-dashed border-lilac-300 bg-white/60" : "border-lilac-100"}`}>
                <div className="flex min-w-0 flex-1 gap-3">
                  <Link href={`/admin/products/${p.id}`} className={`relative h-24 w-[72px] shrink-0 overflow-hidden rounded-lg bg-lilac-50 ${p.status === "inactive" ? "opacity-60" : ""}`}>
                    <Image src={productImage(p.images)} alt="" fill sizes="72px" className="object-cover" />
                  </Link>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${p.status === "active" ? "bg-green-100 text-green-800" : "bg-plum-900/10 text-plum-900/70"}`}>{p.status === "active" ? "● Active" : "○ Inactive"}</span>
                      <span className="font-mono text-xs text-plum-900/60">{p.sku}</span>
                    </div>
                    <Link href={`/admin/products/${p.id}`} className="mt-1 block font-medium leading-snug hover:text-plum-600">{p.name}</Link>
                    <p className="text-xs text-plum-900/60">{audienceLabel[p.audience]} › {cat(p)?.name ?? p.categorySlug}</p>
                    <p className="mt-1 text-sm">
                      <b>{p.priceOnRequest || !(p.price > 0) ? <span className="text-amber-700">Price on request – edit to add price & stock</span> : inr(p.salePrice ?? p.price)}</b>
                      {p.salePrice && !p.priceOnRequest ? <s className="ml-1.5 text-xs text-plum-900/40">{inr(p.price)}</s> : null}
                      <span className={`ml-3 text-xs font-medium ${level === "out" ? "text-red-600" : level === "low" ? "text-amber-700" : "text-plum-900/60"}`}>
                        {level === "out" ? "Out of stock" : `${st} pcs${level === "low" ? " · low" : ""}`}
                      </span>
                    </p>
                    <p className="text-xs text-plum-900/50">{p.colors.map((c) => c.name).join(", ")} · {p.sizes.join(", ")} · {p.images.length} photo{p.images.length === 1 ? "" : "s"}</p>
                  </div>
                </div>
                <ProductRowActions id={p.id} slug={p.slug} name={p.name} status={p.status} />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
