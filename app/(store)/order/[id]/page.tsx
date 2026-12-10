import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckCircle2, Package, Truck, Home, ClipboardCheck, Box, XCircle } from "lucide-react";
import { db } from "@/lib/db";
import { readSession } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { formatDate, inr, ORDER_STATUS_LABEL, waLink } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";
import { WhatsAppIcon } from "@/components/layout/WhatsAppFloat";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

const FLOW: { s: OrderStatus; icon: typeof Package }[] = [
  { s: "placed", icon: ClipboardCheck },
  { s: "confirmed", icon: CheckCircle2 },
  { s: "packed", icon: Box },
  { s: "shipped", icon: Truck },
  { s: "out_for_delivery", icon: Package },
  { s: "delivered", icon: Home },
];

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ k?: string; new?: string }> }) {
  const [{ id }, sp, session, settings] = await Promise.all([params, searchParams, readSession(), getSettings()]);
  const o = await db.get("orders", id);
  if (!o) notFound();
  const allowed = (sp.k && o.accessKey && sp.k === o.accessKey) || (session && (session.role === "admin" || session.uid === o.userId));
  if (!allowed) notFound();

  const idx = FLOW.findIndex((f) => f.s === o.status);
  const cancelled = o.status === "cancelled";

  return (
    <div className="container-x max-w-4xl py-10">
      {sp.new && (
        <div className="mb-8 rounded-3xl bg-gradient-to-br from-plum-800 to-plum-600 p-8 text-center text-white">
          <CheckCircle2 className="mx-auto size-12 text-gold-light" />
          <h1 className="mt-3 font-display text-4xl font-semibold">Thank you for your order!</h1>
          <p className="mt-2 text-white/80">Order <b>{o.number}</b> is confirmed. We&apos;ve sent the details to {o.email}.</p>
          <p className="mt-1 text-xs text-white/60">Bookmark this page to track your order anytime.</p>
        </div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Order {o.number}</p>
          <h2 className="font-display text-3xl font-semibold">{ORDER_STATUS_LABEL[o.status]}</h2>
          <p className="text-sm text-plum-900/60">Placed on {formatDate(o.createdAt)} · {o.paymentMethod === "cod" ? "Cash on Delivery" : "Paid online"} · Payment {o.paymentStatus}</p>
        </div>
        <a href={waLink(settings.whatsapp, `Hi Aparna Collections, I have a question about my order ${o.number}.`)} target="_blank" rel="noopener noreferrer" className="btn-wa py-2.5"><WhatsAppIcon className="size-4" /> Help with this order</a>
      </div>

      {cancelled ? (
        <div className="card mt-8 flex items-center gap-3 p-6 text-red-700"><XCircle className="size-6" /> This order was cancelled. Any payment made will be refunded to the original method.</div>
      ) : o.status === "pending_payment" ? (
        <div className="card mt-8 p-6 text-amber-800">We haven&apos;t received payment for this order yet. If money was deducted, it will update automatically within a few minutes.</div>
      ) : (
        <ol className="card mt-8 grid grid-cols-3 gap-y-6 p-6 sm:grid-cols-6">
          {FLOW.map((f, k) => {
            const done = k <= idx;
            const at = o.timeline.findLast((t) => t.status === f.s)?.at;
            return (
              <li key={f.s} className="relative flex flex-col items-center text-center">
                {k > 0 && <span className={`absolute right-1/2 top-5 hidden h-0.5 w-full sm:block ${done ? "bg-plum-600" : "bg-lilac-200"}`} />}
                <span className={`relative z-10 grid size-10 place-items-center rounded-full ${done ? "bg-plum-700 text-white" : "bg-lilac-100 text-plum-900/40"}`}><f.icon className="size-5" /></span>
                <span className={`mt-2 text-xs ${done ? "font-medium text-plum-900" : "text-plum-900/50"}`}>{ORDER_STATUS_LABEL[f.s]}</span>
                {at && <span className="text-[10px] text-plum-900/50">{formatDate(at)}</span>}
              </li>
            );
          })}
        </ol>
      )}
      {o.trackingUrl && <a href={o.trackingUrl} target="_blank" rel="noopener noreferrer" className="btn-outline mt-4">Track with courier →</a>}

      <div className="mt-8 grid gap-6 md:grid-cols-[1fr_280px]">
        <div className="card divide-y divide-lilac-100 px-6">
          {o.lines.map((l, k) => (
            <div key={k} className="flex gap-4 py-4">
              <div className="relative h-24 w-18 shrink-0 overflow-hidden rounded-xl bg-lilac-50"><Image src={l.image} alt="" fill sizes="72px" className="object-cover" /></div>
              <div className="flex-1 text-sm"><p className="font-medium">{l.name}</p><p className="text-plum-900/60">Size {l.size} · {l.color} · Qty {l.qty}</p></div>
              <p className="text-sm font-semibold">{inr(l.unitPrice * l.qty)}</p>
            </div>
          ))}
        </div>
        <div className="space-y-4">
          <div className="card space-y-2 p-5 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>{inr(o.subtotal)}</span></div>
            {o.discount > 0 && <div className="flex justify-between text-green-700"><span>Coupon {o.couponCode}</span><span>− {inr(o.discount)}</span></div>}
            {o.pointsRedeemed > 0 && <div className="flex justify-between text-green-700"><span>Points</span><span>− {inr(o.pointsRedeemed)}</span></div>}
            <div className="flex justify-between"><span>Shipping</span><span>{o.shipping ? inr(o.shipping) : "FREE"}</span></div>
            <div className="flex justify-between border-t border-lilac-100 pt-2 font-semibold"><span>Total</span><span>{inr(o.total)}</span></div>
          </div>
          <div className="card p-5 text-sm">
            <p className="label">Delivering to</p>
            <p className="font-medium">{o.address.name}</p>
            <p className="text-plum-900/70">{o.address.line1}{o.address.line2 ? `, ${o.address.line2}` : ""}<br />{o.address.city}, {o.address.state} – {o.address.pincode}<br />{o.address.phone}</p>
          </div>
        </div>
      </div>
      <div className="mt-8 flex gap-3"><Link href="/" className="btn-primary">Continue shopping</Link>{session && <Link href="/account" className="btn-outline">My orders</Link>}</div>
    </div>
  );
}
