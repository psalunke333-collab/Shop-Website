import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getApprovedReviews, getCategories, getProductBySlug, getProducts, getProductsByIds, getSettings, similarProducts } from "@/lib/data";
import { SITE_URL, audienceLabel, audiencePath } from "@/lib/site";
import { productImage, totalStock } from "@/lib/format";
import { currentUser } from "@/lib/auth";
import { isActive, onRequest } from "@/lib/variants";
import ProductGallery from "@/components/product/ProductGallery";
import ProductPurchase from "@/components/product/ProductPurchase";
import FrequentlyBought from "@/components/product/FrequentlyBought";
import Reviews from "@/components/product/Reviews";
import SectionHeader from "@/components/home/SectionHeader";
import ProductRail from "@/components/home/ProductRail";
import ClientProductStrip from "@/components/home/ClientProductStrip";
import { TRYON_ENABLED } from "@/lib/features";
import { ASK_LINE } from "@/lib/product-input-shared";

type Props = { params: Promise<{ slug: string }> };

/** Admins can open inactive products to preview them; customers get a 404. */
async function loadProduct(slug: string) {
  const user = await currentUser();
  return getProductBySlug(slug, { includeInactive: user?.role === "admin" });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await loadProduct((await params).slug);
  if (!p) return {};
  if (!isActive(p)) return { title: `Preview: ${p.name}`, robots: { index: false, follow: false } };
  const price = p.salePrice ?? p.price;
  return {
    title: p.name,
    description: `${p.description.slice(0, 140)}${onRequest(p) ? "" : ` – ₹${price}`}. Shop at APARNA COLLECTIONS, Pune.`,
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: { title: p.name, description: p.description, images: p.images.slice(0, 1), type: "website" },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const p = await loadProduct(slug);
  if (!p) notFound();
  const preview = !isActive(p);
  const [all, reviews, settings, cats, fbt] = await Promise.all([getProducts(), getApprovedReviews(p.id), getSettings(), getCategories(p.audience), getProductsByIds(p.frequentlyBoughtWith)]);
  // "please ask us on WhatsApp for the price" only while the product has no price
  const shownDetails = onRequest(p) ? p.details : p.details.filter((d) => !ASK_LINE.test(d));
  const similar = similarProducts(all, p, 8);
  const cat = cats.find((c) => c.slug === p.categorySlug);
  const url = `${SITE_URL}/product/${p.slug}`;
  const alternatives = [...similar, ...all.filter((x) => x.audience === p.audience)]
    .filter((x, i, arr) => TRYON_ENABLED && x.tryOnEnabled && x.id !== p.id && arr.findIndex((y) => y.id === x.id) === i)
    .slice(0, 10)
    .map((x) => ({ id: x.id, slug: x.slug, name: x.name, images: x.images, tryOnImageIndex: x.tryOnImageIndex }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    image: p.images,
    description: p.description,
    sku: p.sku,
    brand: { "@type": "Brand", name: "APARNA COLLECTIONS" },
    // no public price yet → no Offer (search engines must not show ₹0)
    ...(onRequest(p)
      ? {}
      : {
          offers: {
            "@type": "Offer",
            url,
            priceCurrency: "INR",
            price: p.salePrice ?? p.price,
            availability: totalStock(p.stock) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          },
        }),
    ...(p.reviewCount ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: p.reviewCount } } : {}),
  };

  return (
    <div className="container-x pt-6">
      {preview && (
        <div role="status" className="mb-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <b>Preview only.</b> This product is <b>Inactive</b>, so customers can&apos;t see it. Turn it Active in the admin portal to publish it.{" "}
          <Link href={`/admin/products/${p.id}`} className="font-medium underline">Edit product</Link>
        </div>
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="mb-6 text-xs text-plum-900/60">
        <Link href="/" className="hover:underline">Home</Link> /{" "}
        <Link href={audiencePath[p.audience]} className="hover:underline">{audienceLabel[p.audience]}</Link> /{" "}
        {cat && <><Link href={`${audiencePath[p.audience]}/${cat.slug}`} className="hover:underline">{cat.name}</Link> / </>}
        <span className="text-plum-900">{p.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <ProductGallery images={p.images.length ? p.images : [productImage([])]} name={p.name} />
        </div>
        <div className="space-y-8">
          <ProductPurchase
            p={p}
            whatsapp={settings.whatsapp}
            productUrl={url}
            tryOnAlternatives={alternatives}
            freeShippingThreshold={settings.freeShippingThreshold}
            categoryName={cat?.name ?? audienceLabel[p.audience]}
          />
          <div className="divide-y divide-lilac-100 border-y border-lilac-100">
            <details open className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between font-medium">Description <span className="transition group-open:rotate-45">+</span></summary>
              <p className="mt-3 text-sm leading-relaxed text-plum-900/80">{p.description}</p>
            </details>
            {shownDetails.length > 0 && (
              <details className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between font-medium">Fabric & care <span className="transition group-open:rotate-45">+</span></summary>
                <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-plum-900/80">{shownDetails.map((d) => <li key={d}>{d}</li>)}</ul>
              </details>
            )}
            <details className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between font-medium">Shipping & exchange <span className="transition group-open:rotate-45">+</span></summary>
              <p className="mt-3 text-sm leading-relaxed text-plum-900/80">Dispatched within 1–2 working days. Delivered in 3–7 days across India. Free shipping above ₹{settings.freeShippingThreshold}. Unused items with tags can be exchanged within 7 days of delivery. In Pune? Pick up from our Dhayari boutique – just message us on WhatsApp.</p>
            </details>
          </div>
        </div>
      </div>

      {fbt.length > 0 && (
        <div className="mt-16">
          <FrequentlyBought main={p} others={fbt} />
        </div>
      )}

      <div className="mt-20">
        <Reviews productId={p.id} reviews={reviews} rating={p.rating} />
      </div>

      {similar.length > 0 && (
        <section className="mt-20">
          <SectionHeader eyebrow="You may also like" title="Similar styles" href={cat ? `${audiencePath[p.audience]}/${cat.slug}` : audiencePath[p.audience]} />
          <ProductRail products={similar.slice(0, 4)} />
        </section>
      )}
      <div className="-mx-4 sm:-mx-6 lg:-mx-8">
        <ClientProductStrip kind="recent" excludeId={p.id} eyebrow="Your history" title="Recently viewed" />
      </div>
    </div>
  );
}
