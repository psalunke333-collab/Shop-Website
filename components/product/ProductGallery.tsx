"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn } from "lucide-react";
import { PLACEHOLDER_IMG } from "@/lib/format";

export default function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const list = images.length ? images : [PLACEHOLDER_IMG];
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [lightbox, setLightbox] = useState(false);

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      {list.length > 1 && (
        <div className="no-scrollbar flex gap-3 overflow-x-auto md:w-20 md:flex-col">
          {list.map((src, k) => (
            <button key={k} onClick={() => setI(k)} aria-label={`View image ${k + 1}`} className={`relative aspect-[3/4] w-16 shrink-0 overflow-hidden rounded-xl border-2 transition md:w-full ${k === i ? "border-plum-700" : "border-transparent opacity-70 hover:opacity-100"}`}>
              <Image src={src} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
      <div className="relative flex-1">
        <div
          className="relative aspect-[3/4] cursor-zoom-in overflow-hidden rounded-3xl bg-lilac-50"
          onMouseMove={onMove}
          onMouseLeave={() => setZoom(null)}
          onClick={() => setLightbox(true)}
        >
          <Image
            src={list[i]}
            alt={`${name} – image ${i + 1}`}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover transition-transform duration-200"
            style={zoom ? { transform: "scale(2)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          />
          <span className="pointer-events-none absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs text-plum-800 shadow">
            <ZoomIn className="size-3.5" />
            <span className="[@media(hover:hover)]:hidden">Tap to enlarge</span>
            <span className="hidden [@media(hover:hover)]:inline">Hover to zoom · click to enlarge</span>
          </span>
        </div>
        {list.length > 1 && (
          <>
            <button onClick={() => setI((i - 1 + list.length) % list.length)} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow md:hidden" aria-label="Previous image"><ChevronLeft className="size-4" /></button>
            <button onClick={() => setI((i + 1) % list.length)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow md:hidden" aria-label="Next image"><ChevronRight className="size-4" /></button>
          </>
        )}
      </div>
      {lightbox && (
        <div className="keep-light fixed inset-0 z-[90] bg-plum-950/95 animate-fade-in" role="dialog" aria-modal="true" aria-label="Image viewer">
          <button onClick={() => setLightbox(false)} className="absolute right-4 top-4 z-10 rounded-full bg-white/10 p-3 text-white hover:bg-white/20" aria-label="Close"><X className="size-5" /></button>
          <div className="relative h-full w-full">
            <Image src={list[i].replace(/w=\d+/, "w=1800")} alt={name} fill sizes="100vw" className="object-contain" />
          </div>
          {list.length > 1 && (
            <>
              <button onClick={() => setI((i - 1 + list.length) % list.length)} className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white" aria-label="Previous image"><ChevronLeft /></button>
              <button onClick={() => setI((i + 1) % list.length)} className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-3 text-white" aria-label="Next image"><ChevronRight /></button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
