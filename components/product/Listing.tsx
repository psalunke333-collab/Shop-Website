import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import type { Product } from "@/lib/types";
import { applyFilters, type Filters as F } from "@/lib/data";
import Filters, { SortSelect, type FilterOptions } from "./Filters";
import { ProductGrid } from "./ProductCard";

export interface ListingProps {
  title: string;
  eyebrow?: string;
  description?: string;
  hero?: string;
  base: Product[];
  filters: F;
  categoryNames: Record<string, string>;
  showCategoryFilter?: boolean;
  crumbs?: { label: string; href?: string }[];
  chips?: { label: string; href: string; active?: boolean }[];
  children?: React.ReactNode;
}

export default function Listing(props: ListingProps) {
  const { base, filters } = props;
  const results = applyFilters(base, filters);

  const counts = new Map<string, number>();
  base.forEach((p) => counts.set(p.categorySlug, (counts.get(p.categorySlug) ?? 0) + 1));
  const colors = new Map<string, string>();
  base.forEach((p) => p.colors.forEach((c) => colors.set(c.name, c.hex)));
  const sizes = Array.from(new Set(base.flatMap((p) => p.sizes)));

  const options: FilterOptions = {
    categories: Array.from(counts.entries()).map(([slug, count]) => ({ slug, count, name: props.categoryNames[slug] ?? slug })),
    sizes,
    colors: Array.from(colors.entries()).map(([name, hex]) => ({ name, hex })),
    priceMax: Math.max(0, ...base.map((p) => p.price)),
    showCategories: props.showCategoryFilter ?? true,
  };

  return (
    <div>
      <section className={`relative overflow-hidden ${props.hero ? "keep-light h-56 sm:h-72" : "bg-lilac-50 py-12 sm:py-16"}`}>
        {props.hero && (
          <>
            <Image src={props.hero} alt="" fill priority sizes="100vw" className="object-cover object-[center_30%]" />
            <div className="absolute inset-0 bg-gradient-to-r from-plum-950/80 via-plum-900/50 to-transparent" />
          </>
        )}
        <div className={`container-x relative ${props.hero ? "flex h-full flex-col justify-center text-white" : ""}`}>
          {props.crumbs && (
            <nav aria-label="Breadcrumb" className={`mb-3 text-xs ${props.hero ? "text-lilac-200" : "text-plum-900/60"}`}>
              {props.crumbs.map((c, i) => (
                <span key={i}>
                  {i > 0 && " / "}
                  {c.href ? <Link href={c.href} className="hover:underline">{c.label}</Link> : c.label}
                </span>
              ))}
            </nav>
          )}
          {props.eyebrow && <p className={`eyebrow ${props.hero ? "text-lilac-200" : ""}`}>{props.eyebrow}</p>}
          <h1 className={`mt-1 font-display text-4xl font-semibold sm:text-5xl ${props.hero ? "text-white" : "text-plum-900"}`}>{props.title}</h1>
          {props.description && <p className={`mt-2 max-w-xl text-sm sm:text-base ${props.hero ? "text-white/85" : "text-plum-900/70"}`}>{props.description}</p>}
        </div>
      </section>

      {props.chips && props.chips.length > 0 && (
        <div className="border-b border-lilac-100 bg-white">
          <div className="container-x no-scrollbar flex gap-2 overflow-x-auto py-3">
            {props.chips.map((c) => (
              <Link key={c.href} href={c.href} className={`chip shrink-0 ${c.active ? "chip-active" : ""}`}>{c.label}</Link>
            ))}
          </div>
        </div>
      )}

      {props.children}

      <div className="container-x mt-8 grid gap-10 lg:grid-cols-[240px_1fr]">
        <Suspense>
          <Filters options={options} />
        </Suspense>
        <div>
          <div className="mb-6 flex items-center justify-between gap-3">
            <p className="text-sm text-plum-900/60">{results.length} {results.length === 1 ? "style" : "styles"}</p>
            <Suspense>
              <SortSelect />
            </Suspense>
          </div>
          {results.length ? (
            <ProductGrid products={results} cols={3} />
          ) : (
            <div className="card grid place-items-center px-6 py-20 text-center">
              <p className="font-display text-2xl text-plum-900">No styles match these filters</p>
              <p className="mt-2 text-sm text-plum-900/60">Try removing a filter, or ask us on WhatsApp – new pieces arrive every week.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
