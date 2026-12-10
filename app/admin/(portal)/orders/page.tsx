import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate, inr } from "@/lib/format";
import { PageHead, StatusPill, Table } from "@/components/admin/ui";

const FILTERS = [["", "All"], ["open", "To fulfil"], ["shipped", "Shipped"], ["delivered", "Delivered"], ["pending_payment", "Awaiting payment"], ["cancelled", "Cancelled"]];

export default async function OrdersAdmin({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").toLowerCase().trim();
  const orders = (await db.all("orders"))
    .filter((o) => !sp.status || (sp.status === "open" ? ["placed", "confirmed", "packed"].includes(o.status) : o.status === sp.status))
    .filter((o) => !q || o.number.toLowerCase().includes(q) || o.address.name.toLowerCase().includes(q) || o.phone.includes(q) || o.email.includes(q))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div>
      <PageHead title="Orders" sub={`${orders.length} orders`} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map(([v, l]) => <Link key={v} href={v ? `/admin/orders?status=${v}` : "/admin/orders"} className={`chip ${sp.status === v || (!sp.status && !v) ? "chip-active" : ""}`}>{l}</Link>)}
        <form className="ml-auto"><input name="q" defaultValue={sp.q} placeholder="Search order no., name, phone…" className="input w-64 bg-white py-2" /></form>
      </div>
      <Table head={["Order", "Date", "Customer", "Items", "Total", "Payment", "Status"]}>
        {orders.map((o) => (
          <tr key={o.id} className="hover:bg-lilac-50/40">
            <td className="px-4 py-3"><Link href={`/admin/orders/${o.id}`} className="font-medium text-plum-700 hover:underline">{o.number}</Link></td>
            <td className="whitespace-nowrap px-4 py-3">{formatDate(o.createdAt)}</td>
            <td className="px-4 py-3">{o.address.name}<p className="text-xs text-plum-900/50">{o.phone}{o.userId ? "" : " · guest"}</p></td>
            <td className="px-4 py-3">{o.lines.reduce((s, l) => s + l.qty, 0)}</td>
            <td className="px-4 py-3 tabular-nums">{inr(o.total)}</td>
            <td className="px-4 py-3 text-xs">{o.paymentMethod === "cod" ? "COD" : "Online"} · {o.paymentStatus}</td>
            <td className="px-4 py-3"><StatusPill status={o.status} /></td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
