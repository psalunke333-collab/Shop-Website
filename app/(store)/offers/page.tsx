import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getBanners, getProducts } from "@/lib/data";
import { COLLECTIONS } from "@/lib/site";
import Countdown from "@/components/home/Countdown";
import SectionHeader from "@/components/home/SectionHeader";
import { ProductGrid } from "@/components/product/ProductCard";

export const metadata: Metadata = { title: "Offers & Festive Collections", description: "Festive sales, clearance, coupons and seasonal collections at APARNA COLLECTIONS." };

export default async function OffersPage() {
  const [offers, products, coupons] = await Promise.all([getBanners("offer"), getProducts(), db.find("coupons", (c) => c.active)]);
  const onSale = products.filter((p) => p.salePrice && p.salePrice < p.price).sort((a, b) => (b.price - (b.salePrice ?? b.price)) / b.price - (a.price - (a.salePrice ?? a.price)) / a.price);
  const live = coupons.filter((c) => !c.expiresAt || new Date(c.expiresAt) > new Date());

  return (
    <div>
      <section className="bg-plum-900 py-14 text-white">
        <div className="container-x text-center">
          <p className="eyebrow text-lilac-300">Offers</p>
          <h1 className="mt-2 font-display text-5xl font-semibold">Festive Offers & Collections</h1>
          <p className="mx-auto mt-3 max-w-xl text-white/75">Limited-time deals, seasonal edits and exclusive coupon codes.</p>
        </div>
      </section>

      {offers.map((o) => (
        <section key={o.id} className="container-x mt-10">
          <div className="relative overflow-hidden rounded-3xl">
            <Image src={o.image} alt="" fill sizes="100vw" className="object-cover object-[center_30%]" />
            <div className="absolute inset-0 bg-gradient-to-r from-plum-950/90 to-plum-900/20" />
            <div className="relative p-8 text-white sm:p-12">
              {o.badge && <span className="rounded-full bg-gold px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.25em]">{o.badge}</span>}
              <h2 className="mt-4 font-display text-4xl font-semibold">{o.title}</h2>
              <p className="mt-2 text-white/85">{o.subtitle}</p>
              {o.endsAt && <div className="mt-6"><Countdown endsAt={o.endsAt} dark /></div>}
              <Link href={o.ctaHref === "/offers" ? "#sale" : o.ctaHref} className="btn mt-6 bg-white text-plum-900">{o.ctaLabel}</Link>
            </div>
          </div>
        </section>
      ))}

      <section className="container-x mt-16">
        <SectionHeader eyebrow="Coupon codes" title="Apply at checkout" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {live.map((c) => (
            <div key={c.id} className="card flex items-center gap-4 border-dashed p-5">
              <div className="rounded-xl bg-lilac-50 px-4 py-3 font-display text-xl font-semibold tracking-widest text-plum-800">{c.code}</div>
              <div className="text-sm">
                <p className="text-plum-900">{c.description}</p>
                {c.expiresAt && <p className="mt-1 text-xs text-plum-600">Ends in <Countdown endsAt={c.expiresAt} compact /></p>}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container-x mt-16">
        <SectionHeader eyebrow="Seasonal & festive" title="Shop the collections" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {COLLECTIONS.map((c) => (
            <Link key={c.slug} href={`/collections/${c.slug}`} className="group relative aspect-[3/4] overflow-hidden rounded-2xl">
              <Image src={c.image} alt={c.name} fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover object-top transition duration-700 group-hover:scale-105" />
              <div className={`absolute inset-0 bg-gradient-to-t ${c.accent} via-transparent to-transparent`} />
              {(c.slug === "clearance" || c.slug === "special-discounts") && <span className="absolute right-3 top-3 rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-bold text-white">SALE</span>}
              <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                <h3 className="font-display text-xl font-semibold sm:text-2xl">{c.name}</h3>
                <p className="hidden text-xs text-white/80 sm:block">{c.blurb}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section id="sale" className="container-x mt-16 scroll-mt-28">
        <SectionHeader eyebrow="On sale now" title="Biggest discounts" />
        <ProductGrid products={onSale} />
      </section>
    </div>
  );
}
