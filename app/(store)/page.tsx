import Image from "next/image";
import Link from "next/link";
import { Sparkles, Truck, ShieldCheck, RotateCcw, MessageCircle, Star } from "lucide-react";
import { getBanners, getShopCategories, getProducts, getSettings, currentFestiveTag } from "@/lib/data";
import { COLLECTIONS, SLOGAN, INSTAGRAM_HANDLE, audiencePath } from "@/lib/site";
import { Instagram } from "@/components/icons";
import HeroSlider from "@/components/home/HeroSlider";
import SectionHeader from "@/components/home/SectionHeader";
import ProductRail from "@/components/home/ProductRail";
import Countdown from "@/components/home/Countdown";
import Newsletter from "@/components/home/Newsletter";
import ClientProductStrip from "@/components/home/ClientProductStrip";
import { db } from "@/lib/db";

const TESTIMONIALS = [
  { name: "Priya S.", place: "Dhayari, Pune", text: "Beautiful collection and such warm service! The kurta set I bought for Navratri got so many compliments.", rating: 5 },
  { name: "Anjali P.", place: "Kothrud", text: "Finally a boutique with good feeding kurtis that actually look stylish. Great quality for the price.", rating: 5 },
  { name: "Meera D.", place: "Warje", text: "Bought party wear for my son and a gown for myself – both perfect fits. WhatsApp support is super quick.", rating: 5 },
];

export default async function Home() {
  const [products, heroes, offers, ladies, kids, settings, approvedPhotoReviews] = await Promise.all([
    getProducts(),
    getBanners("hero"),
    getBanners("offer"),
    getShopCategories("ladies"),
    getShopCategories("kids"),
    getSettings(),
    db.find("reviews", (r) => r.approved && !!r.photo),
  ]);
  const newArrivals = products.filter((p) => p.isNew).slice(0, 8);
  const trending = products.filter((p) => p.isTrending).sort((a, b) => b.popularity - a.popularity).slice(0, 8);
  const best = products.filter((p) => p.isBestSeller).sort((a, b) => b.popularity - a.popularity).slice(0, 8);
  const festive = currentFestiveTag();
  const festivePicks = products.filter((p) => p.tags.includes(festive.tag)).slice(0, 4);
  const offer = offers[0];

  return (
    <>
      <HeroSlider banners={heroes} />

      {/* trust strip */}
      <section className="border-b border-lilac-100 bg-white">
        <div className="container-x grid grid-cols-2 gap-4 py-6 text-sm md:grid-cols-4">
          {[
            [Truck, "Free shipping", `On orders above ₹${settings.freeShippingThreshold}`],
            [RotateCcw, "Easy exchanges", "Hassle-free size exchanges"],
            [ShieldCheck, "Secure payments", "UPI, cards, wallets & COD"],
            [MessageCircle, "WhatsApp support", "Ask us anything, anytime"],
          ].map(([Icon, t, s]) => {
            const I = Icon as typeof Truck;
            return (
              <div key={t as string} className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lilac-50 text-plum-700"><I className="size-5" /></span>
                <div>
                  <p className="font-medium text-plum-900">{t as string}</p>
                  <p className="text-xs text-plum-900/60">{s as string}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* categories */}
      <section className="container-x mt-20">
        <SectionHeader eyebrow="Shop by category" title="Curated for every moment" center />
        <div className="no-scrollbar -mx-4 flex gap-5 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0 lg:grid-cols-6">
          {[...ladies.slice(0, 8), ...kids.slice(0, 4)].map((c) => (
            <Link key={c.id} href={`${audiencePath[c.audience]}/${c.slug}`} className="group w-28 shrink-0 text-center sm:w-auto">
              <div className="relative mx-auto aspect-square w-full overflow-hidden rounded-full border-4 border-white bg-lilac-100 shadow-md ring-1 ring-lilac-200 transition group-hover:ring-plum-500">
                {c.image ? (
                  <Image src={c.image} alt={c.name} fill sizes="160px" className="object-cover object-top transition duration-500 group-hover:scale-110" />
                ) : (
                  <span className="grid h-full place-items-center font-display text-3xl text-plum-600">{c.name[0]}</span>
                )}
              </div>
              <p className="mt-3 text-sm font-medium text-plum-900 group-hover:text-plum-600">{c.name}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* seasonal banners */}
      <section className="container-x mt-20 grid gap-5 md:grid-cols-3">
        {COLLECTIONS.filter((c) => ["navratri", "diwali", "wedding"].includes(c.slug)).map((c, i) => (
          <Link key={c.slug} href={`/collections/${c.slug}`} className={`keep-light group relative overflow-hidden rounded-3xl ${i === 0 ? "md:row-span-2 aspect-[3/4] md:aspect-auto" : "aspect-[4/3]"}`}>
            <Image src={c.image} alt={c.name} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover object-top transition duration-700 group-hover:scale-105" />
            <div className={`absolute inset-0 bg-gradient-to-t ${c.accent} via-transparent to-transparent`} />
            <div className="absolute inset-x-0 bottom-0 p-6 text-white">
              <p className="text-[11px] uppercase tracking-[0.3em] text-white/80">Collection</p>
              <h3 className="mt-1 font-display text-3xl font-semibold">{c.name}</h3>
              <p className="mt-1 text-sm text-white/85">{c.blurb}</p>
              <span className="mt-4 inline-block border-b border-white pb-0.5 text-sm font-medium">Shop now</span>
            </div>
          </Link>
        ))}
        <div className="keep-light relative overflow-hidden rounded-3xl bg-plum-800 p-8 text-white md:col-span-2">
          <p className="eyebrow text-lilac-300">The Aparna promise</p>
          <p className="mt-3 max-w-lg font-display text-3xl italic leading-snug sm:text-4xl">“{SLOGAN}”</p>
          <Link href="/about" className="btn mt-6 bg-white text-plum-900 hover:bg-lilac-100">Our story</Link>
          <Sparkles className="absolute -right-4 -top-4 size-40 text-white/5" />
        </div>
      </section>

      {/* new arrivals */}
      <section className="container-x mt-24">
        <SectionHeader eyebrow="Just landed" title="New Arrivals" href="/new-arrivals" />
        <ProductRail products={newArrivals} />
      </section>

      {/* trending – shown once a product is ticked "Trending" in the admin */}
      {trending.length > 0 && (
        <section className="container-x mt-24">
          <SectionHeader eyebrow="Loved right now" title="Trending Products" href="/ladies-wear?sort=popular" />
          <ProductRail products={trending} />
        </section>
      )}

      {/* offer with countdown */}
      {offer && (
        <section className="container-x mt-24">
          <div className="keep-light relative overflow-hidden rounded-3xl">
            <Image src={offer.image} alt="" fill sizes="100vw" className="object-cover object-[center_30%]" />
            <div className="absolute inset-0 bg-gradient-to-r from-plum-950/90 via-plum-900/70 to-plum-900/10" />
            <div className="relative grid gap-8 p-8 text-white sm:p-14 md:grid-cols-2">
              <div>
                {offer.badge && <span className="rounded-full bg-gold px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.25em]">{offer.badge}</span>}
                <h2 className="mt-4 font-display text-4xl font-semibold sm:text-5xl">{offer.title}</h2>
                <p className="mt-3 text-white/85">{offer.subtitle}</p>
                {offer.endsAt && (
                  <div className="mt-6">
                    <p className="mb-2 text-xs uppercase tracking-[0.25em] text-white/70">Ends in</p>
                    <Countdown endsAt={offer.endsAt} dark />
                  </div>
                )}
                <Link href={offer.ctaHref} className="btn mt-8 bg-white text-plum-900 hover:bg-lilac-100">{offer.ctaLabel}</Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* best sellers */}
      <section className="container-x mt-24">
        <SectionHeader eyebrow="Customer favourites" title="Best Sellers" href="/ladies-wear?sort=rating" />
        <ProductRail products={best} />
      </section>

      {/* festival picks */}
      {festivePicks.length > 0 && (
        <section className="container-x mt-24">
          <SectionHeader eyebrow={`Picked for ${festive.label}`} title="Festive Recommendations" href={`/collections/${festive.tag}`} />
          <ProductRail products={festivePicks} />
        </section>
      )}

      {/* exclusive offers */}
      <section className="container-x mt-24">
        <SectionHeader eyebrow="Exclusive offers" title="More reasons to shop" center />
        <div className="grid gap-5 md:grid-cols-3">
          {[
            ["WELCOME10", "10% off your first order", "New to Aparna? Your first look is on us."],
            ["FLAT200", "₹200 off above ₹1,499", "Stock up on everyday kurtis & palazzos."],
            ["FREESHIP", "Free shipping on any order", "No minimum, delivered to your door."],
          ].map(([code, t, s]) => (
            <div key={code} className="card relative overflow-hidden p-7">
              <p className="eyebrow">Use code</p>
              <p className="mt-2 font-display text-3xl font-semibold tracking-widest text-plum-800">{code}</p>
              <p className="mt-3 font-medium text-plum-900">{t}</p>
              <p className="mt-1 text-sm text-plum-900/60">{s}</p>
              <div className="absolute -right-8 -top-8 size-28 rounded-full bg-lilac-100" />
            </div>
          ))}
        </div>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <Link href="/account#referral" className="card flex items-center gap-4 p-6 transition hover:border-plum-500">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-lilac-50 text-2xl">🎁</span>
            <div><p className="font-medium">Refer a friend, earn 100 points</p><p className="text-sm text-plum-900/60">Share your code – you both get rewarded.</p></div>
          </Link>
          <Link href="/account#loyalty" className="card flex items-center gap-4 p-6 transition hover:border-plum-500">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-lilac-50 text-2xl">💜</span>
            <div><p className="font-medium">Aparna Loyalty Points</p><p className="text-sm text-plum-900/60">Earn 1 point per ₹100. Birthday month? Use BDAY15.</p></div>
          </Link>
        </div>
      </section>

      <ClientProductStrip kind="for-you" eyebrow="Personalised" title="Picked for you" />
      <ClientProductStrip kind="recent" eyebrow="Pick up where you left off" title="Recently Viewed" />

      {/* testimonials */}
      <section className="mt-24 bg-lilac-50 py-20">
        <div className="container-x">
          <SectionHeader eyebrow="Kind words" title="What our customers say" center />
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {TESTIMONIALS.map((t) => (
              <figure key={t.name} className="card p-6">
                <div className="flex gap-0.5">{Array.from({ length: t.rating }).map((_, k) => <Star key={k} className="size-4 fill-gold text-gold" />)}</div>
                <blockquote className="mt-4 font-display text-lg italic leading-relaxed text-plum-900">“{t.text}”</blockquote>
                <figcaption className="mt-4 text-sm"><span className="font-medium">{t.name}</span> <span className="text-plum-900/50">· {t.place}</span></figcaption>
              </figure>
            ))}
          </div>
          {approvedPhotoReviews.length > 0 && (
            <div className="mt-10">
              <p className="eyebrow mb-4 text-center">Customer photo reviews</p>
              <div className="flex justify-center gap-3 overflow-x-auto">
                {approvedPhotoReviews.slice(0, 8).map((r) => (
                  <div key={r.id} className="relative size-28 shrink-0 overflow-hidden rounded-2xl">
                    <Image src={r.photo!} alt={`Photo review by ${r.name}`} fill sizes="112px" className="object-cover" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* instagram gallery */}
      <section className="container-x mt-24">
        <SectionHeader eyebrow={INSTAGRAM_HANDLE} title="Shop our Instagram" href={settings.instagram} linkLabel="Follow us" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {settings.instagramGallery.slice(0, 8).map((src, k) => (
            <a key={k} href={settings.instagram} target="_blank" rel="noopener noreferrer" className="group relative aspect-square overflow-hidden rounded-2xl">
              <Image src={src} alt={`Aparna Collections on Instagram ${k + 1}`} fill sizes="(max-width: 640px) 50vw, 25vw" className="object-cover object-top transition duration-700 group-hover:scale-110" />
              <span className="absolute inset-0 grid place-items-center bg-plum-900/0 text-white opacity-0 transition group-hover:bg-plum-900/40 group-hover:opacity-100">
                <Instagram className="size-8" />
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* newsletter */}
      <section className="container-x mt-24">
        <div className="grid items-center gap-8 rounded-3xl bg-cream p-8 sm:p-14 md:grid-cols-2">
          <div>
            <p className="eyebrow">Stay in style</p>
            <h2 className="section-title mt-2">Get new arrivals & festive offers</h2>
            <p className="mt-3 text-sm text-plum-900/70">Be the first to know about new collections, festive launches and member-only discounts.</p>
          </div>
          <Newsletter source="home" />
        </div>
      </section>

      <section className="container-x mt-16 flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-xs uppercase tracking-[0.25em] text-plum-900/50">
        <span className="flex items-center gap-2"><RotateCcw className="size-4" /> Easy exchanges</span>
        <span className="flex items-center gap-2"><ShieldCheck className="size-4" /> 100% secure checkout</span>
        <span className="flex items-center gap-2"><Truck className="size-4" /> Pan-India delivery</span>
      </section>
    </>
  );
}
