import "server-only";
import { db } from "./db";
import type { Order, OrderStatus, User } from "./types";
import { sendEmail, sendWhatsApp } from "./notify";
import { inr, ORDER_STATUS_LABEL } from "./format";
import { pointsEarned } from "./pricing";
import { adjustVariant } from "./variants";
import { SITE_URL } from "./site";

export async function nextOrderNumber() {
  const orders = await db.all("orders");
  const max = orders.reduce((m, o) => Math.max(m, Number(o.number.replace(/\D/g, "")) || 0), 24000);
  return `AC-${max + 1}`;
}

export function isBirthdayMonth(u?: Pick<User, "birthday"> | null) {
  if (!u?.birthday) return false;
  return new Date(u.birthday).getMonth() === new Date().getMonth();
}

export const orderLink = (o: Order) => `${SITE_URL}/order/${o.id}${o.accessKey ? `?k=${o.accessKey}` : ""}`;

/** Runs once an order is confirmed (COD placed, or online payment verified). Idempotent via `finalised` guard. */
const inFlight = new Set<string>();

export async function finaliseOrder(orderId: string, payment?: { razorpayPaymentId: string }) {
  if (inFlight.has(orderId)) return db.get("orders", orderId);
  inFlight.add(orderId);
  try {
    return await finaliseInner(orderId, payment);
  } finally {
    inFlight.delete(orderId);
  }
}

async function finaliseInner(orderId: string, payment?: { razorpayPaymentId: string }) {
  const o = await db.get("orders", orderId);
  if (!o) return null;
  if (o.status !== "pending_payment") return o; // already finalised (e.g. webhook + client verify both arrive)

  // stock & popularity
  for (const l of o.lines) {
    const p = await db.get("products", l.productId);
    if (!p) continue;
    adjustVariant(p, l.color, l.size, -l.qty);
    p.popularity += l.qty * 2;
    p.updatedAt = new Date().toISOString();
    await db.put("products", p);
  }
  if (o.couponCode) {
    const c = await db.findOne("coupons", (x) => x.code === o.couponCode);
    if (c) await db.update("coupons", c.id, { usedCount: c.usedCount + 1 });
  }
  if (o.userId) {
    const u = await db.get("users", o.userId);
    if (u && o.pointsRedeemed) await db.update("users", u.id, { loyaltyPoints: Math.max(0, u.loyaltyPoints - o.pointsRedeemed) });
    await db.remove("carts", o.userId);
  }
  const now = new Date().toISOString();
  const updated: Order = {
    ...o,
    status: "placed",
    paymentStatus: payment ? "paid" : o.paymentStatus,
    razorpayPaymentId: payment?.razorpayPaymentId ?? o.razorpayPaymentId,
    timeline: [...o.timeline.filter((t) => t.status !== "pending_payment"), { status: "placed", at: now }],
  };
  await db.put("orders", updated);

  const summary = `Thank you for shopping with APARNA COLLECTIONS!\n\nOrder ${o.number} – ${inr(o.total)} (${o.paymentMethod === "cod" ? "Cash on Delivery" : "Paid online"})\n${o.lines.map((l) => `• ${l.name} (${l.size}) × ${l.qty}`).join("\n")}\n\nTrack your order: ${orderLink(updated)}`;
  if (o.email) await sendEmail(o.email, `Order ${o.number} confirmed – APARNA COLLECTIONS`, summary);
  if (o.phone) await sendWhatsApp(o.phone, summary); // transactional update for an order the customer placed
  return updated;
}

export async function setOrderStatus(orderId: string, status: OrderStatus, note?: string, trackingUrl?: string) {
  const o = await db.get("orders", orderId);
  if (!o) return null;
  const now = new Date().toISOString();
  const updated: Order = { ...o, status, trackingUrl: trackingUrl ?? o.trackingUrl, timeline: [...o.timeline, { status, at: now, note }] };
  if (status === "delivered" && o.paymentMethod === "cod") updated.paymentStatus = "paid";
  await db.put("orders", updated);

  // loyalty points when delivered
  if (status === "delivered" && o.status !== "delivered" && o.userId) {
    const u = await db.get("users", o.userId);
    if (u) await db.update("users", u.id, { loyaltyPoints: u.loyaltyPoints + pointsEarned(o.total) });
  }
  // restock on cancel
  if (status === "cancelled" && o.status !== "cancelled" && o.status !== "pending_payment") {
    for (const l of o.lines) {
      const p = await db.get("products", l.productId);
      if (p) {
        adjustVariant(p, l.color, l.size, l.qty);
        await db.put("products", p);
      }
    }
  }
  const msg = `APARNA COLLECTIONS: your order ${o.number} is now "${ORDER_STATUS_LABEL[status]}".${trackingUrl ? `\nCourier tracking: ${trackingUrl}` : ""}\nDetails: ${orderLink(updated)}`;
  if (o.email) await sendEmail(o.email, `Order ${o.number}: ${ORDER_STATUS_LABEL[status]}`, msg);
  if (o.phone) await sendWhatsApp(o.phone, msg);
  return updated;
}
