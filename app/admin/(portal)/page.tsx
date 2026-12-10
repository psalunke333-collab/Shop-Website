import Image from "next/image";
import Link from "next/link";
import { AlertTriangle, FileSpreadsheet, PackagePlus } from "lucide-react";
import { db } from "@/lib/db";
import { formatDate, inr, totalStock, productImage } from "@/lib/format";
import { PageHead, Panel, Stat, StatusPill, Table } from "@/components/admin/ui";
import BarChart from "@/components/admin/BarChart";
import { razorpayConfigured } from "@/lib/razorpay";
import { LOW_STOCK_LIMIT, stockLevel } from "@/lib/variants";

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const days = [7, 30, 90].includes(Number((await searchParams).days)) ? Number((await searchParams).days) : 30;
  const [orders, products, users, reviews, carts, settings, categories] = await Promise.all([
    db.all("orders"), db.all("products"), db.all("users"), db.find("reviews", (r) => !r.approved), db.all("carts"), db.get("settings", "store"), db.all("categories"),
  ]);
  const since = Date.now() - days * 86400000;
  const valid = orders.filter((o) => o.status !== "cancelled" && o.status !== "pending_payment");
  const inRange = valid.filter((o) => new Date(o.createdAt).getTime() >= since);
  const revenue = inRange.reduce((s, o) => s + o.total, 0);
  const aov = inRange.length ? revenue / inRange.length : 0;
  const customers = users.filter((u) => u.role === "customer");
  const newCustomers = customers.filter((u) => new Date(u.createdAt).getTime() >= since).length;

  // daily revenue series
  const series: { label: string; value: number; sub: string }[] = [];
  for (let d = days - 1; d >= 0; d--) {
    const day = new Date(Date.now() - d * 86400000);
    const key = day.toISOString().slice(0, 10);
    const dayOrders = inRange.filter((o) => o.createdAt.slice(0, 10) === key);
    series.push({ label: day.toLocaleDateString("en-IN", { day: "numeric", month: "short" }), value: dayOrders.reduce((s, o) => s + o.total, 0), sub: `${dayOrders.length} order${dayOrders.length === 1 ? "" : "s"}` });
  }

  // best sellers & category split (units)
  const units = new Map<string, number>();
  const catRev = new Map<string, number>();
  for (const o of inRange)
    for (const l of o.lines) {
      units.set(l.productId, (units.get(l.productId) ?? 0) + l.qty);
      const p = products.find((x) => x.id === l.productId);
      if (p) catRev.set(p.categorySlug, (catRev.get(p.categorySlug) ?? 0) + l.unitPrice * l.qty);
    }
  const best = [...units.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id, n]) => ({ p: products.find((x) => x.id === id), n })).filter((x) => x.p);
  const catSeries = [...catRev.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const catMax = Math.max(1, ...catSeries.map((c) => c[1]));
  const lowStock = products.filter((p) => stockLevel(p) !== "ok").sort((a, b) => totalStock(a.stock) - totalStock(b.stock));

  // product overview (admin portal)
  const active = products.filter((p) => p.status === "active").length;
  const kurtis = products.filter((p) => p.audience === "ladies" && p.categorySlug.includes("kurti")).length;
  const sarees = products.filter((p) => p.categorySlug.includes("saree")).length;
  const outCount = products.filter((p) => stockLevel(p) === "out").length;
  const lowCount = products.filter((p) => stockLevel(p) === "low").length;
  const recentlyAdded = [...products].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  const recent = [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  const toFulfil = orders.filter((o) => ["placed", "confirmed", "packed"].includes(o.status)).length;
  const catName = (slug: string) => categories.find((c) => c.slug === slug)?.name ?? slug;

  return (
    <div className="space-y-6">
      <PageHead
        title="Dashboard"
        sub={`Your products, and sales for the last ${days} days`}
        action={
          <div className="flex gap-1 rounded-full bg-white p-1 ring-1 ring-lilac-100">
            {[7, 30, 90].map((d) => <Link key={d} href={`/admin?days=${d}`} className={`rounded-full px-4 py-1.5 text-xs font-medium ${d === days ? "bg-plum-800 text-white" : "text-plum-800 hover:bg-lilac-50"}`}>{d} days</Link>)}
          </div>
        }
      />

      {(!razorpayConfigured() || !settings?.phone || !settings?.whatsapp) && (
        <div className="space-y-1 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="flex items-center gap-2 font-medium"><AlertTriangle className="size-4" /> Finish setting up your store</p>
          {(!settings?.phone || !settings?.whatsapp) && <p>• Add your phone & WhatsApp number in <Link href="/admin/settings" className="underline">Store Settings</Link> (WhatsApp buttons currently open a share sheet).</p>}
          {!razorpayConfigured() && <p>• Online payments are off (Cash on Delivery works). Add <code>RAZORPAY_KEY_ID</code> / <code>RAZORPAY_KEY_SECRET</code> to accept UPI & cards.</p>}
        </div>
      )}

      <section aria-labelledby="products-overview" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="products-overview" className="text-sm font-semibold uppercase tracking-wider text-plum-900">Products</h2>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/products/new" className="btn-primary py-2"><PackagePlus className="size-4" /> Add New Product</Link>
            <Link href="/admin/products/bulk" className="btn-outline bg-white py-2"><FileSpreadsheet className="size-4" /> Bulk upload</Link>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
          <Stat label="Total products" value={String(products.length)} href="/admin/products" />
          <Stat label="Active" value={String(active)} sub="on the website" href="/admin/products?status=active" />
          <Stat label="Inactive" value={String(products.length - active)} sub="hidden" href="/admin/products?status=inactive" />
          <Stat label="Kurtis" value={String(kurtis)} href="/admin/products?aud=ladies&group=kurti" />
          <Stat label="Sarees" value={String(sarees)} href="/admin/products?group=saree" />
          <Stat label="Out of stock" value={String(outCount)} href="/admin/products?stock=out" />
          <Stat label="Low stock" value={String(lowCount)} sub={`1–${LOW_STOCK_LIMIT} pieces left`} href="/admin/products?stock=low" />
        </div>
        <Panel title="Recently added" action={<Link href="/admin/products" className="text-xs text-plum-700 underline">Manage products</Link>}>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {recentlyAdded.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/products/${p.id}`} className="group block">
                  <div className={`relative aspect-[3/4] overflow-hidden rounded-xl bg-lilac-50 ${p.status === "inactive" ? "opacity-50" : ""}`}>
                    <Image src={productImage(p.images)} alt="" fill sizes="160px" className="object-cover transition group-hover:scale-105" />
                    {p.status === "inactive" && <span className="absolute left-1.5 top-1.5 rounded bg-white/90 px-1.5 text-[10px] font-medium">Inactive</span>}
                  </div>
                  <p className="mt-1.5 line-clamp-1 text-sm font-medium group-hover:text-plum-600">{p.name}</p>
                  <p className="text-xs text-plum-900/55">{formatDate(p.createdAt)} · {p.priceOnRequest || !(p.price > 0) ? "Price on request" : inr(p.salePrice ?? p.price)}</p>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </section>

      <h2 className="pt-2 text-sm font-semibold uppercase tracking-wider text-plum-900">Sales</h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Revenue" value={inr(revenue)} sub={`${inRange.length} orders`} href="/admin/orders" />
        <Stat label="Avg. order value" value={inr(aov)} />
        <Stat label="To fulfil" value={String(toFulfil)} sub="placed / confirmed / packed" href="/admin/orders?status=open" />
        <Stat label="Customers" value={String(customers.length)} sub={`+${newCustomers} new`} href="/admin/customers" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="Daily revenue" className="xl:col-span-2">
          <BarChart data={series} ariaLabel={`Daily revenue for the last ${days} days`} />
        </Panel>
        <Panel title="Revenue by category">
          {catSeries.length ? (
            <ul className="space-y-3">
              {catSeries.map(([slug, v]) => (
                <li key={slug} className="text-sm">
                  <div className="flex justify-between"><span>{catName(slug)}</span><span className="tabular-nums text-plum-900/70">{inr(v)}</span></div>
                  <div className="mt-1 h-2 rounded-full bg-lilac-50"><div className="h-full rounded-[4px] bg-[#6b3fa0]" style={{ width: `${(v / catMax) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-plum-900/50">No sales in this period yet.</p>}
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel title="Best-selling products" className="xl:col-span-1">
          {best.length ? (
            <ol className="space-y-3">
              {best.map(({ p, n }, i) => (
                <li key={p!.id} className="flex items-center gap-3 text-sm">
                  <span className="w-4 text-plum-900/40">{i + 1}</span>
                  <div className="relative h-12 w-9 shrink-0 overflow-hidden rounded-md bg-lilac-50"><Image src={productImage(p!.images)} alt="" fill sizes="36px" className="object-cover" /></div>
                  <Link href={`/admin/products/${p!.id}`} className="line-clamp-1 flex-1 hover:underline">{p!.name}</Link>
                  <span className="tabular-nums font-medium">{n} sold</span>
                </li>
              ))}
            </ol>
          ) : <p className="text-sm text-plum-900/50">No sales yet.</p>}
        </Panel>
        <Panel title="Recent orders" className="xl:col-span-2" action={<Link href="/admin/orders" className="text-xs text-plum-700 underline">All orders</Link>}>
          <Table head={["Order", "Customer", "Date", "Total", "Status"]}>
            {recent.map((o) => (
              <tr key={o.id} className="hover:bg-lilac-50/50">
                <td className="px-4 py-2.5"><Link href={`/admin/orders/${o.id}`} className="font-medium text-plum-700 hover:underline">{o.number}</Link></td>
                <td className="px-4 py-2.5">{o.address.name}</td>
                <td className="px-4 py-2.5 whitespace-nowrap">{formatDate(o.createdAt)}</td>
                <td className="px-4 py-2.5 tabular-nums">{inr(o.total)}</td>
                <td className="px-4 py-2.5"><StatusPill status={o.status} /></td>
              </tr>
            ))}
          </Table>
        </Panel>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Panel title={`Low & out of stock (${lowStock.length})`} action={<Link href="/admin/inventory?low=1" className="text-xs text-plum-700 underline">Restock</Link>}>
          <ul className="space-y-2 text-sm">
            {lowStock.slice(0, 6).map((p) => (
              <li key={p.id} className="flex justify-between gap-2"><span className="line-clamp-1">{p.name}</span><span className={`shrink-0 font-medium ${totalStock(p.stock) === 0 ? "text-red-600" : "text-amber-700"}`}>{totalStock(p.stock) === 0 ? "Out" : `${totalStock(p.stock)} left`}</span></li>
            ))}
            {!lowStock.length && <li className="text-plum-900/50">All products well stocked.</li>}
          </ul>
        </Panel>
        <Stat label="Reviews awaiting approval" value={String(reviews.length)} href="/admin/reviews" />
        <Stat label="Abandoned carts" value={String(carts.length)} sub="Logged-in customers with items in bag" href="/admin/marketing" />
      </div>
    </div>
  );
}
