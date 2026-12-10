import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { parseJson } from "@/lib/http";
import { finaliseOrder } from "@/lib/orders";
import { verifyPaymentSignature } from "@/lib/razorpay";

const Body = z.object({
  orderId: z.string().max(40),
  razorpay_order_id: z.string().max(60),
  razorpay_payment_id: z.string().max(60),
  razorpay_signature: z.string().max(200),
});

/** Called by the browser after Razorpay Checkout succeeds. The HMAC signature proves the payment is genuine. */
export async function POST(req: Request) {
  const p = await parseJson(req, Body);
  if ("error" in p) return p.error;
  const o = await db.get("orders", p.data.orderId);
  if (!o || o.razorpayOrderId !== p.data.razorpay_order_id) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (!verifyPaymentSignature(p.data.razorpay_order_id, p.data.razorpay_payment_id, p.data.razorpay_signature)) {
    await db.update("orders", o.id, { paymentStatus: "failed" });
    return NextResponse.json({ error: "Payment verification failed. If money was deducted it will be refunded automatically – or contact us on WhatsApp." }, { status: 400 });
  }
  await finaliseOrder(o.id, { razorpayPaymentId: p.data.razorpay_payment_id });
  return NextResponse.json({ ok: true });
}
