"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Banner } from "@/lib/types";

export default function HeroSlider({ banners }: { banners: Banner[] }) {
  const [i, setI] = useState(0);
  const n = banners.length;
  useEffect(() => {
    if (n < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 6500);
    return () => clearInterval(t);
  }, [n]);
  if (!n) return null;
  return (
    <section className="keep-light relative h-[78vh] min-h-[520px] overflow-hidden bg-plum-950" aria-roledescription="carousel" aria-label="Featured collections">
      {banners.map((b, k) => (
        <div key={b.id} className={`absolute inset-0 transition-opacity duration-1000 ${k === i ? "opacity-100" : "pointer-events-none opacity-0"}`} aria-hidden={k !== i}>
          <Image src={b.image} alt={b.title} fill priority={k === 0} sizes="100vw" className={`object-cover object-[center_25%] transition-transform duration-[7000ms] ease-out ${k === i ? "scale-105" : "scale-100"}`} />
          <div className="absolute inset-0 bg-gradient-to-r from-plum-950/85 via-plum-900/45 to-transparent" />
          <div className="container-x relative flex h-full items-center">
            <div key={k === i ? `on-${i}` : "off"} className="max-w-xl text-white">
              {b.badge && <span className="inline-block animate-fade-up rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.3em] backdrop-blur">{b.badge}</span>}
              <h1 className="mt-5 animate-fade-up font-display text-5xl font-semibold leading-[1.05] [animation-delay:120ms] sm:text-6xl md:text-7xl">{b.title}</h1>
              <p className="mt-5 max-w-md animate-fade-up text-base text-white/85 [animation-delay:240ms] sm:text-lg">{b.subtitle}</p>
              <div className="mt-8 flex animate-fade-up flex-wrap gap-3 [animation-delay:360ms]">
                <Link href={b.ctaHref} className="btn bg-white text-plum-900 hover:bg-lilac-100">{b.ctaLabel}</Link>
                <Link href="/new-arrivals" className="btn border border-white/50 text-white hover:bg-white/10">✦ New arrivals</Link>
              </div>
            </div>
          </div>
        </div>
      ))}
      {n > 1 && (
        <>
          <button onClick={() => setI((i - 1 + n) % n)} className="absolute left-4 top-1/2 hidden -translate-y-1/2 rounded-full border border-white/30 p-3 text-white backdrop-blur transition hover:bg-white/20 md:block" aria-label="Previous slide"><ChevronLeft className="size-5" /></button>
          <button onClick={() => setI((i + 1) % n)} className="absolute right-4 top-1/2 hidden -translate-y-1/2 rounded-full border border-white/30 p-3 text-white backdrop-blur transition hover:bg-white/20 md:block" aria-label="Next slide"><ChevronRight className="size-5" /></button>
          <div className="absolute inset-x-0 bottom-8 flex justify-center gap-2">
            {banners.map((b, k) => (
              <button key={b.id} onClick={() => setI(k)} aria-label={`Slide ${k + 1}`} className={`h-1.5 rounded-full transition-all ${k === i ? "w-10 bg-white" : "w-4 bg-white/40"}`} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
