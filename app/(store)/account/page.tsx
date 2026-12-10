import Link from "next/link";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { Gift, Package, Star, Cake } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, inr, ORDER_STATUS_LABEL } from "@/lib/format";
import { isBirthdayMonth } from "@/lib/orders";
import { AddressBook, LogoutButton, ProfileForm, ReferralBox } from "@/components/account/AccountForms";

export const metadata: Metadata = { title: "My Account", robots: { index: false } };

export default async function AccountPage() {
  const u = await requireUser("/account");
  const orders = (await db.find("orders", (o) => o.userId === u.id)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const bday = isBirthdayMonth(u);

  return (
    <div className="container-x py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">My account</p>
          <h1 className="section-title">Hello, {u.name.split(" ")[0]} 💜</h1>
        </div>
        <LogoutButton />
      </div>

      {bday && (
        <div className="mt-6 flex items-center gap-4 rounded-2xl bg-gradient-to-r from-gold to-amber-400 p-5 text-white">
          <Cake className="size-8" />
          <p><b>Happy birthday month!</b> Enjoy 15% off with code <b className="tracking-widest">BDAY15</b> on orders above ₹999.</p>
        </div>
      )}

      <div className="mt-8 grid gap-5 md:grid-cols-3">
        <div id="loyalty" className="card scroll-mt-28 p-6">
          <Star className="size-6 text-gold" />
          <p className="mt-3 font-display text-4xl font-semibold text-plum-900">{u.loyaltyPoints}</p>
          <p className="text-sm text-plum-900/60">Loyalty points · worth {inr(u.loyaltyPoints)}</p>
          <p className="mt-3 text-xs text-plum-900/50">Earn 1 point per ₹100 on delivered orders. Redeem at checkout (up to 20% of order value).</p>
        </div>
        <div id="referral" className="card scroll-mt-28 p-6 md:col-span-2">
          <Gift className="size-6 text-plum-600" />
          <p className="mt-3 font-medium">Refer a friend – you both get 100 points</p>
          <p className="mb-4 text-sm text-plum-900/60">Share your code. When a friend creates an account with it, you each receive 100 loyalty points.</p>
          <ReferralBox code={u.referralCode} origin={origin} />
        </div>
      </div>

      <section className="mt-10">
        <h2 className="font-display text-3xl font-semibold">Order history</h2>
        {orders.length ? (
          <div className="mt-4 overflow-x-auto rounded-2xl border border-lilac-100 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-lilac-50 text-left text-xs uppercase tracking-wider text-plum-800"><tr><th className="px-4 py-3">Order</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Items</th><th className="px-4 py-3">Total</th><th className="px-4 py-3">Status</th><th /></tr></thead>
              <tbody className="divide-y divide-lilac-100">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-medium">{o.number}</td>
                    <td className="px-4 py-3">{formatDate(o.createdAt)}</td>
                    <td className="px-4 py-3">{o.lines.reduce((s, l) => s + l.qty, 0)}</td>
                    <td className="px-4 py-3">{inr(o.total)}</td>
                    <td className="px-4 py-3"><span className="rounded-full bg-lilac-100 px-2.5 py-1 text-xs text-plum-800">{ORDER_STATUS_LABEL[o.status]}</span></td>
                    <td className="px-4 py-3 text-right"><Link href={`/order/${o.id}`} className="text-plum-700 underline">Track</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="card mt-4 flex items-center gap-4 p-6"><Package className="size-6 text-lilac-400" /> No orders yet. <Link href="/new-arrivals" className="text-plum-700 underline">Start shopping</Link></div>
        )}
      </section>

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <section>
          <h2 className="mb-4 font-display text-3xl font-semibold">Profile & preferences</h2>
          <div className="card p-6"><ProfileForm u={u} /></div>
        </section>
        <section>
          <h2 className="mb-4 font-display text-3xl font-semibold">Saved addresses</h2>
          <AddressBook addresses={u.addresses} />
        </section>
      </div>
    </div>
  );
}
