import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { finaliseOrder } from "@/lib/orders";
import { verifyWebhookSignature } from "@/lib/razorpay";

/**
 * Razorpay webhook (Dashboard → Settings → Webhooks → URL: https://<your-site>/api/payments/webhook,
 * events: payment.captured, payment.failed). Safety net if the customer closes the tab after paying.
 */
export async function POST(req: Request) {
  const raw = await req.text();
  const sig = req.headers.get("x-razorpay-signature") ?? "";
  if (!verifyWebhookSignature(raw, sig)) return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  const evt = JSON.parse(raw) as { event: string; payload?: { payment?: { entity?: { id: string; order_id: string } } } };
  const pay = evt.payload?.payment?.entity;
  if (!pay?.order_id) return NextResponse.json({ ok: true });
  const o = await db.findOne("orders", (x) => x.razorpayOrderId === pay.order_id);
  if (!o) return NextResponse.json({ ok: true });
  if (evt.event === "payment.captured" || evt.event === "order.paid") await finaliseOrder(o.id, { razorpayPaymentId: pay.id });
  else if (evt.event === "payment.failed" && o.status === "pending_payment") await db.update("orders", o.id, { paymentStatus: "failed" });
  return NextResponse.json({ ok: true });
}
