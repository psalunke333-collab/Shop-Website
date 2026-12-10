"use client";

import Image from "next/image";
import { useState } from "react";
import { BadgeCheck, Camera, Star } from "lucide-react";
import type { Review } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { useShop } from "@/components/providers/ShopProvider";

export default function Reviews({ productId, reviews, rating }: { productId: string; reviews: Review[]; rating: number }) {
  const { user } = useShop();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ rating: 5, title: "", body: "", name: user?.name ?? "" });
  const [photo, setPhoto] = useState<File | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [err, setErr] = useState("");

  const dist = [5, 4, 3, 2, 1].map((s) => reviews.filter((r) => r.rating === s).length);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("sending");
    const fd = new FormData();
    fd.set("productId", productId);
    Object.entries(form).forEach(([k, v]) => fd.set(k, String(v)));
    if (photo) fd.set("photo", photo);
    const r = await fetch("/api/reviews", { method: "POST", body: fd });
    const d = await r.json();
    if (r.ok) setState("done");
    else {
      setErr(d.error ?? "Could not submit review");
      setState("error");
    }
  };

  return (
    <section id="reviews" className="scroll-mt-28">
      <div className="grid gap-10 lg:grid-cols-[300px_1fr]">
        <div>
          <h2 className="section-title text-3xl sm:text-4xl">Ratings & Reviews</h2>
          {reviews.length > 0 ? (
            <div className="mt-5">
              <p className="font-display text-5xl font-semibold text-plum-900">{rating.toFixed(1)}<span className="text-xl text-plum-900/40"> / 5</span></p>
              <p className="text-sm text-plum-900/60">{reviews.length} review{reviews.length > 1 ? "s" : ""}</p>
              <div className="mt-4 space-y-1.5">
                {dist.map((n, k) => (
                  <div key={k} className="flex items-center gap-2 text-xs">
                    <span className="w-6">{5 - k}★</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-lilac-100"><div className="h-full rounded-full bg-gold" style={{ width: `${reviews.length ? (n / reviews.length) * 100 : 0}%` }} /></div>
                    <span className="w-5 text-right text-plum-900/50">{n}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-plum-900/60">No reviews yet – be the first!</p>
          )}
          <button onClick={() => setOpen((o) => !o)} className="btn-outline mt-6 w-full">Write a review</button>
        </div>

        <div className="space-y-5">
          {open && state !== "done" && (
            <form onSubmit={submit} className="card space-y-4 p-6">
              <div>
                <p className="label">Your rating</p>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button type="button" key={s} onClick={() => setForm({ ...form, rating: s })} aria-label={`${s} stars`}>
                      <Star className={`size-7 ${s <= form.rating ? "fill-gold text-gold" : "text-lilac-300"}`} />
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label" htmlFor="rv-name">Name</label><input id="rv-name" required maxLength={60} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" /></div>
                <div><label className="label" htmlFor="rv-title">Title</label><input id="rv-title" required maxLength={80} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input" /></div>
              </div>
              <div><label className="label" htmlFor="rv-body">Review</label><textarea id="rv-body" required minLength={10} maxLength={1500} rows={4} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className="input" /></div>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-plum-700">
                <Camera className="size-4" /> {photo ? photo.name : "Add a photo of you wearing it (optional)"}
                <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
              </label>
              <p className="text-xs text-plum-900/50">By adding a photo you allow Aparna Collections to show it with your review on this website. Reviews are published after a quick check.</p>
              {state === "error" && <p className="text-sm text-red-600">{err}</p>}
              <button disabled={state === "sending"} className="btn-primary">{state === "sending" ? "Submitting…" : "Submit review"}</button>
            </form>
          )}
          {state === "done" && <p className="card p-6 text-sm text-green-700">Thank you! Your review will appear after a quick check by our team.</p>}
          {reviews.map((r) => (
            <article key={r.id} className="border-b border-lilac-100 pb-5">
              <div className="flex items-center gap-2">
                <span className="text-gold">{"★".repeat(r.rating)}<span className="text-lilac-200">{"★".repeat(5 - r.rating)}</span></span>
                <h3 className="font-sans text-sm font-semibold">{r.title}</h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-plum-900/80">{r.body}</p>
              {r.photo && (
                <div className="relative mt-3 size-24 overflow-hidden rounded-xl">
                  <Image src={r.photo} alt={`Photo by ${r.name}`} fill sizes="96px" className="object-cover" />
                </div>
              )}
              <p className="mt-2 flex items-center gap-2 text-xs text-plum-900/50">
                {r.name} · {formatDate(r.createdAt)}
                {r.verified && <span className="flex items-center gap-1 text-green-700"><BadgeCheck className="size-3.5" /> Verified buyer</span>}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
