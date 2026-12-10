import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatDate, inr, ORDER_STATUS_LABEL, waLink } from "@/lib/format";
import { PageHead, Panel, StatusPill } from "@/components/admin/ui";
import SimpleForm from "@/components/admin/SimpleForm";
import { updateOrder } from "@/app/admin/actions";

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const o = await db.get("orders", (await params).id);
  if (!o) notFound();
  const msg = `Hi ${o.address.name.split(" ")[0]}, this is APARNA COLLECTIONS about your order ${o.number}.`;
  return (
    <div className="space-y-6">
      <PageHead title={`Order ${o.number}`} sub={`Placed ${formatDate(o.createdAt)} · ${o.paymentMethod === "cod" ? "Cash on Delivery" : "Online"} · payment ${o.paymentStatus}`} action={<StatusPill status={o.status} />} />
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Panel title="Items">
            <ul className="divide-y divide-lilac-100">
              {o.lines.map((l, i) => (
                <li key={i} className="flex gap-4 py-3 text-sm">
                  <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-md bg-lilac-50"><Image src={l.image} alt="" fill sizes="48px" className="object-cover" /></div>
                  <div className="flex-1"><p className="font-medium">{l.name}</p><p className="text-plum-900/60">Size {l.size} · {l.color} · Qty {l.qty}</p></div>
                  <p className="tabular-nums">{inr(l.unitPrice * l.qty)}</p>
                </li>
              ))}
            </ul>
            <dl className="mt-3 space-y-1 border-t border-lilac-100 pt-3 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(o.subtotal)}</dd></div>
              {o.discount > 0 && <div className="flex justify-between"><dt>Coupon {o.couponCode}</dt><dd>− {inr(o.discount)}</dd></div>}
              {o.pointsRedeemed > 0 && <div className="flex justify-between"><dt>Loyalty points</dt><dd>− {inr(o.pointsRedeemed)}</dd></div>}
              <div className="flex justify-between"><dt>Shipping</dt><dd>{inr(o.shipping)}</dd></div>
              <div className="flex justify-between font-semibold"><dt>Total</dt><dd>{inr(o.total)}</dd></div>
            </dl>
          </Panel>
          <Panel title="Timeline">
            <ol className="space-y-2 text-sm">
              {o.timeline.map((t, i) => <li key={i} className="flex gap-3"><span className="w-28 shrink-0 text-plum-900/50">{formatDate(t.at)}</span><span className="font-medium">{ORDER_STATUS_LABEL[t.status]}</span>{t.note && <span className="text-plum-900/60">– {t.note}</span>}</li>)}
            </ol>
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title="Update status">
            <SimpleForm action={updateOrder} submit="Update & notify customer" className="space-y-3">
              <input type="hidden" name="id" value={o.id} />
              <label className="block"><span className="label">Order status</span>
                <select name="status" defaultValue={o.status === "pending_payment" ? "placed" : o.status} className="input">
                  {["placed", "confirmed", "packed", "shipped", "out_for_delivery", "delivered", "cancelled"].map((s) => <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>)}
                </select>
              </label>
              <label className="block"><span className="label">Payment status</span>
                <select name="paymentStatus" defaultValue={o.paymentStatus} className="input">{["pending", "paid", "failed", "refunded"].map((s) => <option key={s}>{s}</option>)}</select>
              </label>
              <label className="block"><span className="label">Courier tracking link</span><input name="trackingUrl" defaultValue={o.trackingUrl ?? ""} className="input" placeholder="https://…" /></label>
              <label className="block"><span className="label">Note (shown in timeline)</span><input name="note" className="input" placeholder="e.g. Shipped via Delhivery" /></label>
            </SimpleForm>
          </Panel>
          <Panel title="Customer">
            <div className="space-y-1 text-sm">
              <p className="font-medium">{o.address.name}</p>
              <p>{o.address.line1}{o.address.line2 ? `, ${o.address.line2}` : ""}</p>
              <p>{o.address.city}, {o.address.state} – {o.address.pincode}</p>
              <p><a href={`tel:${o.phone}`} className="underline">{o.phone}</a> · <a href={`mailto:${o.email}`} className="underline">{o.email}</a></p>
              {o.notes && <p className="mt-2 rounded-lg bg-lilac-50 p-2">Note: {o.notes}</p>}
              <a href={waLink(o.phone.replace(/\D/g, "").slice(-10).replace(/^/, "91"), msg)} target="_blank" rel="noopener noreferrer" className="btn-wa mt-3 w-full py-2">WhatsApp customer</a>
              <Link href={`/order/${o.id}`} target="_blank" className="mt-2 block text-center text-xs text-plum-700 underline">View customer tracking page</Link>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
