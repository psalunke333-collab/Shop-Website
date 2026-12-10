import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { db, newId } from "@/lib/db";
import { rateLimit, readSession } from "@/lib/auth";
import { clientIp, parseJson } from "@/lib/http";
import { getSettings } from "@/lib/data";
import { computeTotals } from "@/lib/pricing";
import { productImage } from "@/lib/format";
import { finaliseOrder, isBirthdayMonth, nextOrderNumber } from "@/lib/orders";
import { createRazorpayOrder, razorpayConfigured } from "@/lib/razorpay";
import { isActive, onRequest, variantQty, vkey } from "@/lib/variants";
import type { Order, OrderLine } from "@/lib/types";

const phone = z.string().trim().regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, "Please enter a valid 10-digit Indian mobile number");

const Body = z.object({
  lines: z.array(z.object({ productId: z.string().max(40), size: z.string().max(20), color: z.string().max(40), qty: z.number().int().min(1).max(10) })).min(1, "Your bag is empty").max(30),
  email: z.string().trim().toLowerCase().email("Please enter a valid email").max(120),
  phone,
  address: z.object({
    name: z.string().trim().min(2, "Please enter the recipient's name").max(80),
    phone,
    line1: z.string().trim().min(4, "Please enter your address").max(160),
    line2: z.string().trim().max(160).optional().default(""),
    city: z.string().trim().min(2, "Please enter your city").max(60),
    state: z.string().trim().min(2, "Please choose your state").max(60),
    pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Please enter a valid 6-digit PIN code"),
  }),
  couponCode: z.string().trim().toUpperCase().max(30).optional().nullable(),
  pointsToRedeem: z.number().int().min(0).max(100000).optional().default(0),
  paymentMethod: z.enum(["cod", "online"]),
  saveAddress: z.boolean().optional().default(false),
  notes: z.string().max(500).optional().default(""),
});

export async function POST(req: Request) {
  if (!rateLimit(`order:${clientIp(req)}`, 20, 3600_000)) return NextResponse.json({ error: "Too many attempts – please try again later." }, { status: 429 });
  const parsed = await parseJson(req, Body);
  if ("error" in parsed) return parsed.error;
  const b = parsed.data;

  const [settings, session] = await Promise.all([getSettings(), readSession()]);
  const user = session ? await db.get("users", session.uid) : null;

  // Re-price every line from the database – never trust client prices.
  // Stock is checked per colour + size; the same variant in several lines is counted together.
  const lines: OrderLine[] = [];
  const wanted = new Map<string, number>();
  for (const l of b.lines) {
    const p = await db.get("products", l.productId);
    if (!p || !isActive(p)) return NextResponse.json({ error: "An item in your bag is no longer available." }, { status: 409 });
    if (onRequest(p)) return NextResponse.json({ error: `${p.name} is "price on request" – please ask us on WhatsApp to order it.` }, { status: 409 });
    if (!p.sizes.includes(l.size)) return NextResponse.json({ error: `Please re-select the size for ${p.name}.` }, { status: 409 });
    const color = p.colors.length ? l.color : "";
    if (p.colors.length && !p.colors.some((c) => c.name === color)) return NextResponse.json({ error: `Please re-select the colour for ${p.name}.` }, { status: 409 });
    const key = `${p.id}|${vkey(color, l.size)}`;
    const qty = (wanted.get(key) ?? 0) + l.qty;
    wanted.set(key, qty);
    const inStock = variantQty(p, color, l.size);
    const label = [color, l.size].filter(Boolean).join(" / ");
    if (inStock < qty) return NextResponse.json({ error: inStock > 0 ? `Only ${inStock} left of ${p.name} (${label}). Please update your bag.` : `${p.name} (${label}) just sold out.` }, { status: 409 });
    lines.push({ ...l, color, name: p.name, image: productImage(p.images), unitPrice: p.salePrice ?? p.price, mrp: p.price });
  }

  const previous = await db.find("orders", (o) => o.status !== "cancelled" && o.status !== "pending_payment" && ((!!user && o.userId === user.id) || o.email === b.email || o.phone.replace(/\D/g, "").slice(-10) === b.phone.replace(/\D/g, "").slice(-10)));
  const coupon = b.couponCode ? await db.findOne("coupons", (c) => c.code === b.couponCode) : null;
  if (b.couponCode && !coupon) return NextResponse.json({ error: "This coupon code is not valid." }, { status: 400 });

  const totals = computeTotals({
    lines,
    coupon,
    ctx: { isFirstOrder: previous.length === 0, isBirthdayMonth: isBirthdayMonth(user), isLoggedIn: !!user },
    freeShippingThreshold: settings.freeShippingThreshold,
    shippingFee: settings.shippingFee,
    pointsToRedeem: user ? b.pointsToRedeem : 0,
    availablePoints: user?.loyaltyPoints ?? 0,
  });
  if (totals.couponError) return NextResponse.json({ error: totals.couponError }, { status: 400 });

  if (b.paymentMethod === "online" && !razorpayConfigured()) {
    return NextResponse.json({ error: "Online payment isn't available yet – please choose Cash on Delivery." }, { status: 400 });
  }

  const now = new Date().toISOString();
  const order: Order = {
    id: newId("o"),
    number: await nextOrderNumber(),
    accessKey: crypto.randomBytes(16).toString("hex"),
    userId: user?.id ?? null,
    email: b.email,
    phone: b.phone,
    address: { id: newId("a"), ...b.address },
    lines,
    subtotal: totals.subtotal,
    discount: totals.discount,
    pointsRedeemed: totals.pointsRedeemed,
    shipping: totals.shipping,
    total: totals.total,
    couponCode: coupon && !totals.couponError ? coupon.code : null,
    paymentMethod: b.paymentMethod,
    paymentStatus: "pending",
    status: "pending_payment",
    timeline: [{ status: "pending_payment", at: now }],
    notes: b.notes,
    createdAt: now,
  };

  if (user && b.saveAddress && !user.addresses.some((a) => a.line1 === b.address.line1 && a.pincode === b.address.pincode)) {
    await db.update("users", user.id, { addresses: [...user.addresses, { id: newId("a"), ...b.address, isDefault: user.addresses.length === 0 }], phone: user.phone || b.phone });
  }

  if (b.paymentMethod === "online") {
    try {
      order.razorpayOrderId = await createRazorpayOrder(order.total, order.number);
    } catch (e) {
      return NextResponse.json({ error: e instanceof Error ? e.message : "Payment could not be started" }, { status: 502 });
    }
    await db.put("orders", order);
    return NextResponse.json({
      orderId: order.id,
      accessKey: order.accessKey,
      razorpay: {
        key: process.env.RAZORPAY_KEY_ID,
        order_id: order.razorpayOrderId,
        amount: Math.round(order.total * 100),
        currency: "INR",
        name: "APARNA COLLECTIONS",
        description: `Order ${order.number}`,
        prefill: { name: b.address.name, email: b.email, contact: b.phone },
        theme: { color: "#3d1e5c" },
      },
    });
  }

  await db.put("orders", order);
  await finaliseOrder(order.id);
  return NextResponse.json({ orderId: order.id, accessKey: order.accessKey });
}
