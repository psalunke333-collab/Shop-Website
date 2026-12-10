"use client";

import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Lock, Tag, Check, Loader2, Wallet, Banknote } from "lucide-react";
import { useShop } from "@/components/providers/ShopProvider";
import { computeTotals } from "@/lib/pricing";
import { inr } from "@/lib/format";
import type { Address, Coupon } from "@/lib/types";

const STATES = ["Maharashtra", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry"];

type U = { name: string; email: string; phone: string; addresses: Address[]; loyaltyPoints: number } | null;

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: unknown) => void) => void };
  }
}

export default function CheckoutClient({ user, freeShippingThreshold, shippingFee, onlineEnabled }: { user: U; freeShippingThreshold: number; shippingFee: number; onlineEnabled: boolean }) {
  const { cart, clearCart } = useShop();
  const router = useRouter();
  const def = user?.addresses.find((a) => a.isDefault) ?? user?.addresses[0];
  const [savedId, setSavedId] = useState<string>(def?.id ?? "new");
  const [contact, setContact] = useState({ email: user?.email ?? "", phone: user?.phone ?? "" });
  const [addr, setAddr] = useState({ name: user?.name ?? "", phone: user?.phone ?? "", line1: "", line2: "", city: "Pune", state: "Maharashtra", pincode: "" });
  const [saveAddress, setSaveAddress] = useState(true);
  const [notes, setNotes] = useState("");
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [couponMsg, setCouponMsg] = useState("");
  const [usePoints, setUsePoints] = useState(false);
  const [method, setMethod] = useState<"cod" | "online">(onlineEnabled ? "online" : "cod");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const subtotal = cart.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const totals = useMemo(
    () =>
      computeTotals({
        lines: cart,
        coupon,
        // the server re-validates first-order/birthday rules; the coupon was already checked by the API
        ctx: { isFirstOrder: true, isBirthdayMonth: true, isLoggedIn: !!user },
        freeShippingThreshold,
        shippingFee,
        pointsToRedeem: usePoints ? user?.loyaltyPoints ?? 0 : 0,
        availablePoints: user?.loyaltyPoints ?? 0,
      }),
    [cart, coupon, user, usePoints, freeShippingThreshold, shippingFee],
  );

  const applyCoupon = async () => {
    setCouponMsg("");
    const r = await fetch("/api/coupons/validate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, subtotal, email: contact.email, phone: contact.phone }) });
    const d = await r.json();
    if (r.ok) {
      setCoupon(d.coupon);
      setCouponMsg(`${d.coupon.code} applied – ${d.coupon.description}`);
    } else {
      setCoupon(null);
      setCouponMsg(d.error);
    }
  };

  const address = savedId !== "new" ? user?.addresses.find((a) => a.id === savedId) : null;

  const place = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const a = address ?? addr;
      const r = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: cart.map(({ productId, size, color, qty }) => ({ productId, size, color, qty })),
          email: contact.email,
          phone: contact.phone,
          address: { name: a.name, phone: a.phone, line1: a.line1, line2: a.line2 ?? "", city: a.city, state: a.state, pincode: a.pincode },
          couponCode: coupon?.code ?? null,
          pointsToRedeem: usePoints ? user?.loyaltyPoints ?? 0 : 0,
          paymentMethod: method,
          saveAddress: !!user && savedId === "new" && saveAddress,
          notes,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "Could not place order");
      const done = () => {
        clearCart();
        router.push(`/order/${d.orderId}?k=${d.accessKey}&new=1`);
      };
      if (!d.razorpay) return done();
      if (!window.Razorpay) throw new Error("Payment window couldn't load. Check your connection and try again.");
      const rz = new window.Razorpay({
        ...d.razorpay,
        handler: async (resp: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          const v = await fetch("/api/payments/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: d.orderId, ...resp }) });
          if (v.ok) done();
          else {
            setError((await v.json()).error);
            setBusy(false);
          }
        },
        modal: { ondismiss: () => { setBusy(false); setError("Payment was cancelled. You can try again or choose Cash on Delivery."); } },
      });
      rz.on("payment.failed", () => setError("Payment failed. Please try again or choose Cash on Delivery."));
      rz.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setBusy(false);
    }
  };

  if (!cart.length)
    return (
      <div className="container-x grid place-items-center gap-4 py-24 text-center">
        <p className="font-display text-3xl">Your bag is empty</p>
        <Link href="/new-arrivals" className="btn-primary">Continue shopping</Link>
      </div>
    );

  return (
    <div className="container-x py-10">
      {onlineEnabled && <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />}
      <h1 className="section-title">Checkout</h1>
      {!user && (
        <p className="mt-3 text-sm text-plum-900/70">
          Checking out as a guest. <Link href="/login?next=/checkout" className="font-medium text-plum-700 underline">Log in</Link> to use saved addresses & earn loyalty points.
        </p>
      )}
      <form onSubmit={place} className="mt-8 grid gap-10 lg:grid-cols-[1fr_400px]">
        <div className="space-y-8">
          <Section n={1} title="Contact">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Email" id="c-email"><input id="c-email" type="email" required value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} className="input" autoComplete="email" /></Field>
              <Field label="Mobile (for delivery updates)" id="c-phone"><input id="c-phone" type="tel" required inputMode="numeric" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} className="input" autoComplete="tel" placeholder="10-digit mobile" /></Field>
            </div>
          </Section>

          <Section n={2} title="Delivery address">
            {user && user.addresses.length > 0 && (
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                {user.addresses.map((a) => (
                  <label key={a.id} className={`card cursor-pointer p-4 text-sm transition ${savedId === a.id ? "border-plum-700 ring-2 ring-lilac-200" : ""}`}>
                    <input type="radio" name="addr" className="sr-only" checked={savedId === a.id} onChange={() => setSavedId(a.id)} />
                    <p className="font-medium">{a.name}</p>
                    <p className="text-plum-900/70">{a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.city}, {a.state} – {a.pincode}</p>
                    <p className="text-plum-900/70">{a.phone}</p>
                  </label>
                ))}
                <label className={`card grid cursor-pointer place-items-center p-4 text-sm font-medium text-plum-700 ${savedId === "new" ? "border-plum-700 ring-2 ring-lilac-200" : ""}`}>
                  <input type="radio" name="addr" className="sr-only" checked={savedId === "new"} onChange={() => setSavedId("new")} />+ New address
                </label>
              </div>
            )}
            {savedId === "new" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" id="a-name"><input id="a-name" required value={addr.name} onChange={(e) => setAddr({ ...addr, name: e.target.value })} className="input" autoComplete="name" /></Field>
                <Field label="Phone" id="a-phone"><input id="a-phone" required type="tel" value={addr.phone} onChange={(e) => setAddr({ ...addr, phone: e.target.value })} className="input" /></Field>
                <Field label="House / flat, building, street" id="a-l1" wide><input id="a-l1" required value={addr.line1} onChange={(e) => setAddr({ ...addr, line1: e.target.value })} className="input" autoComplete="address-line1" /></Field>
                <Field label="Area, landmark (optional)" id="a-l2" wide><input id="a-l2" value={addr.line2} onChange={(e) => setAddr({ ...addr, line2: e.target.value })} className="input" autoComplete="address-line2" /></Field>
                <Field label="City" id="a-city"><input id="a-city" required value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} className="input" autoComplete="address-level2" /></Field>
                <Field label="PIN code" id="a-pin"><input id="a-pin" required inputMode="numeric" maxLength={6} value={addr.pincode} onChange={(e) => setAddr({ ...addr, pincode: e.target.value.replace(/\D/g, "") })} className="input" autoComplete="postal-code" /></Field>
                <Field label="State" id="a-state" wide>
                  <select id="a-state" value={addr.state} onChange={(e) => setAddr({ ...addr, state: e.target.value })} className="input">{STATES.map((s) => <option key={s}>{s}</option>)}</select>
                </Field>
                {user && <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} className="accent-plum-700" /> Save this address to my account</label>}
              </div>
            )}
            <div className="mt-4"><Field label="Order note (optional)" id="note"><textarea id="note" rows={2} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} className="input" placeholder="E.g. gift wrap, preferred delivery time" /></Field></div>
          </Section>

          <Section n={3} title="Payment">
            <div className="grid gap-3">
              <PayOption on={method === "online"} disabled={!onlineEnabled} onClick={() => setMethod("online")} icon={<Wallet className="size-5" />} title="Pay online – UPI, cards, net banking, wallets" sub={onlineEnabled ? "Secured by Razorpay" : "Coming soon – online payments are not enabled on this store yet"} />
              <PayOption on={method === "cod"} onClick={() => setMethod("cod")} icon={<Banknote className="size-5" />} title="Cash on Delivery" sub="Pay in cash or UPI when your order arrives" />
            </div>
          </Section>
        </div>

        <aside className="card h-fit space-y-5 p-6 lg:sticky lg:top-28">
          <h2 className="font-display text-2xl font-semibold">Order summary</h2>
          <ul className="max-h-64 space-y-3 overflow-y-auto">
            {cart.map((l) => (
              <li key={`${l.productId}-${l.size}-${l.color}`} className="flex gap-3 text-sm">
                <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-lg bg-lilac-50">
                  <Image src={l.image} alt="" fill sizes="48px" className="object-cover" />
                  <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-plum-800 text-[10px] text-white">{l.qty}</span>
                </div>
                <div className="flex-1"><p className="line-clamp-1">{l.name}</p><p className="text-xs text-plum-900/50">Size {l.size}</p></div>
                <p className="font-medium">{inr(l.unitPrice * l.qty)}</p>
              </li>
            ))}
          </ul>
          <div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-plum-500" />
                <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Coupon code" className="input pl-9 uppercase" aria-label="Coupon code" />
              </div>
              <button type="button" onClick={applyCoupon} disabled={!code} className="btn-outline px-4 py-2">Apply</button>
            </div>
            {couponMsg && <p className={`mt-2 text-xs ${coupon ? "text-green-700" : "text-red-600"}`}>{coupon && <Check className="mr-1 inline size-3" />}{couponMsg}</p>}
            {coupon && <button type="button" onClick={() => { setCoupon(null); setCouponMsg(""); setCode(""); }} className="mt-1 text-xs text-plum-600 underline">Remove coupon</button>}
            {!coupon && <p className="mt-2 text-xs text-plum-900/50">Try WELCOME10 · FLAT200 · FREESHIP</p>}
          </div>
          {user && user.loyaltyPoints > 0 && (
            <label className="flex items-start gap-2 rounded-xl bg-lilac-50 p-3 text-sm">
              <input type="checkbox" checked={usePoints} onChange={(e) => setUsePoints(e.target.checked)} className="mt-0.5 accent-plum-700" />
              <span>Use my <b>{user.loyaltyPoints}</b> loyalty points (1 point = ₹1, up to 20% of order)</span>
            </label>
          )}
          <dl className="space-y-2 border-t border-lilac-100 pt-4 text-sm">
            <Row k="Subtotal" v={inr(totals.subtotal)} />
            {totals.discount > 0 && <Row k={`Coupon (${coupon?.code})`} v={`− ${inr(totals.discount)}`} green />}
            {totals.pointsRedeemed > 0 && <Row k="Loyalty points" v={`− ${inr(totals.pointsRedeemed)}`} green />}
            <Row k="Shipping" v={totals.shipping ? inr(totals.shipping) : "FREE"} green={!totals.shipping} />
            <div className="flex justify-between border-t border-lilac-100 pt-3 text-base font-semibold"><dt>Total</dt><dd className="font-display text-2xl">{inr(totals.total)}</dd></div>
          </dl>
          {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}
          <button disabled={busy} className="btn-primary w-full py-4">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />}
            {method === "cod" ? "Place order (Cash on Delivery)" : `Pay ${inr(totals.total)} securely`}
          </button>
          <p className="text-center text-xs text-plum-900/50">By placing your order you agree to our <Link href="/privacy" className="underline">policies</Link>.</p>
        </aside>
      </form>
    </div>
  );
}

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="card p-6">
      <h2 className="mb-5 flex items-center gap-3 font-display text-2xl font-semibold"><span className="grid size-8 place-items-center rounded-full bg-plum-800 font-sans text-sm text-white">{n}</span>{title}</h2>
      {children}
    </section>
  );
}
function Field({ label, id, wide, children }: { label: string; id: string; wide?: boolean; children: React.ReactNode }) {
  return <div className={wide ? "sm:col-span-2" : ""}><label htmlFor={id} className="label">{label}</label>{children}</div>;
}
function Row({ k, v, green }: { k: string; v: string; green?: boolean }) {
  return <div className={`flex justify-between ${green ? "text-green-700" : ""}`}><dt>{k}</dt><dd>{v}</dd></div>;
}
function PayOption({ on, disabled, onClick, icon, title, sub }: { on: boolean; disabled?: boolean; onClick: () => void; icon: React.ReactNode; title: string; sub: string }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className={`flex items-center gap-4 rounded-2xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${on ? "border-plum-700 bg-lilac-50 ring-2 ring-lilac-200" : "border-lilac-200 bg-white hover:border-plum-500"}`}>
      <span className={`grid size-5 place-items-center rounded-full border-2 ${on ? "border-plum-700" : "border-lilac-300"}`}>{on && <span className="size-2.5 rounded-full bg-plum-700" />}</span>
      <span className="text-plum-700">{icon}</span>
      <span><span className="block text-sm font-medium">{title}</span><span className="text-xs text-plum-900/60">{sub}</span></span>
    </button>
  );
}
