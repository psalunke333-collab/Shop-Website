"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Download, Loader2, RefreshCw, ShieldCheck, ShoppingBag, Sparkles, Trash2, Upload, X, AlertTriangle, Check } from "lucide-react";
import { productImage } from "@/lib/format";
import { clearSavedPhoto, loadSavedPhoto, savePhoto } from "./photoStore";
import CompareSlider from "./CompareSlider";

export interface TryOnProduct {
  id: string;
  slug: string;
  name: string;
  images: string[];
  tryOnImageIndex: number;
}

type Phase = "upload" | "processing" | "result" | "error";

const STEPS = ["Analysing your pose & body shape", "Preserving your face & identity", "Draping the fabric", "Matching colours, prints & texture", "Adding final details"];

export default function TryOnModal({
  product,
  alternatives,
  onClose,
  onAddToCart,
}: {
  product: TryOnProduct;
  alternatives: TryOnProduct[];
  onClose: () => void;
  onAddToCart?: () => void;
}) {
  const [current, setCurrent] = useState(product);
  const [photo, setPhoto] = useState<string | null>(null);
  const [remember, setRemember] = useState(false);
  const [consent, setConsent] = useState(false);
  const [phase, setPhase] = useState<Phase>("upload");
  const [result, setResult] = useState<string | null>(null);
  const [demo, setDemo] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState(0);
  const [view, setView] = useState<"compare" | "side">("compare");
  const fileRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const cancelled = useRef(false);

  useEffect(() => {
    loadSavedPhoto().then((p) => {
      if (p) {
        setPhoto(p);
        setRemember(true);
      }
    });
    document.body.style.overflow = "hidden";
    return () => {
      cancelled.current = true;
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    if (phase !== "processing") return;
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 4500);
    return () => clearInterval(t);
  }, [phase]);

  const onFile = async (f?: File | null) => {
    setError("");
    if (!f) return;
    if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(f.type) && !/\.(jpe?g|png|webp|heic)$/i.test(f.name)) {
      setError("Please choose a JPG, PNG or WEBP photo.");
      return;
    }
    if (f.size > 20 * 1024 * 1024) {
      setError("That photo is over 20 MB – please choose a smaller one.");
      return;
    }
    try {
      setPhoto(await normalise(f));
    } catch {
      setError("We couldn't read that photo. Please try a different JPG or PNG.");
    }
  };

  const run = useCallback(
    async (p: TryOnProduct) => {
      if (!photo) return;
      setCurrent(p);
      setPhase("processing");
      setStep(0);
      setError("");
      setResult(null);
      if (remember) await savePhoto(photo);
      else await clearSavedPhoto();
      try {
        const r = await fetch("/api/tryon", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId: p.id, image: photo, consent: true }) });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error ?? "Try-on failed");
        if (d.mode === "demo") {
          await new Promise((res) => setTimeout(res, 1800));
          setDemo(true);
          setResult(null);
          setPhase("result");
          return;
        }
        setDemo(false);
        const started = Date.now();
        while (!cancelled.current && Date.now() - started < 180_000) {
          await new Promise((res) => setTimeout(res, 2500));
          const s = await fetch(`/api/tryon?token=${encodeURIComponent(d.token)}`).then((x) => x.json());
          if (s.status === "completed") {
            setResult(s.image);
            setPhase("result");
            return;
          }
          if (s.status === "failed" || s.error) throw new Error(s.error ?? "Try-on failed");
        }
        if (!cancelled.current) throw new Error("This is taking longer than usual. Please try again.");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong");
        setPhase("error");
      }
    },
    [photo, remember],
  );

  const deletePhoto = async () => {
    await clearSavedPhoto();
    setPhoto(null);
    setResult(null);
    setRemember(false);
    setPhase("upload");
  };

  const download = async () => {
    const url = result ?? (await demoCard(photo!, productImage(current.images, current.tryOnImageIndex), current.name));
    const a = document.createElement("a");
    if (url.startsWith("data:")) a.href = url;
    else a.href = URL.createObjectURL(await (await fetch(url)).blob());
    a.download = `aparna-tryon-${current.slug}${demo ? "-demo" : ""}.jpg`;
    a.click();
  };

  const garment = productImage(current.images, current.tryOnImageIndex);

  return (
    <div className="fixed inset-0 z-[95] flex items-end justify-center bg-plum-950/60 backdrop-blur-sm dark:bg-black/60 animate-fade-in sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="AI Virtual Try-On">
      <div className="relative flex max-h-[96vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl bg-ivory shadow-2xl sm:rounded-3xl">
        <header className="flex items-center justify-between border-b border-lilac-100 px-5 py-4 sm:px-7">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.25em] text-plum-600"><Sparkles className="size-3.5" /> AI Virtual Try-On</p>
            <h2 className="font-display text-xl font-semibold text-plum-900 sm:text-2xl">{current.name}</h2>
          </div>
          <button onClick={onClose} className="btn-ghost p-2" aria-label="Close try-on"><X className="size-5" /></button>
        </header>

        <div className="flex-1 overflow-y-auto p-5 sm:p-7">
          {phase === "upload" && (
            <div className="grid gap-6 md:grid-cols-[1fr_1.1fr]">
              <div className="space-y-3">
                <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border-2 border-dashed border-lilac-300 bg-lilac-50">
                  {photo ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photo} alt="Your photo" className="h-full w-full object-contain" />
                      <button onClick={deletePhoto} className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-white/95 px-3 py-1.5 text-xs font-medium text-red-600 shadow"><Trash2 className="size-3.5" /> Delete photo</button>
                    </>
                  ) : (
                    <button onClick={() => fileRef.current?.click()} className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center text-plum-800">
                      <span className="grid size-16 place-items-center rounded-full bg-white shadow"><Upload className="size-7" /></span>
                      <span className="font-medium">Upload your full-length photo</span>
                      <span className="text-xs text-plum-900/60">JPG, PNG or WEBP · up to 20 MB</span>
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => fileRef.current?.click()} className="btn-outline py-2.5"><Upload className="size-4" /> {photo ? "Change" : "Upload"}</button>
                  <button onClick={() => camRef.current?.click()} className="btn-outline py-2.5"><Camera className="size-4" /> Camera</button>
                </div>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
                <input ref={camRef} type="file" accept="image/*" capture="user" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
              </div>

              <div className="space-y-5">
                <div className="flex gap-4 rounded-2xl bg-white p-4 ring-1 ring-lilac-100">
                  <div className="relative aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-xl bg-lilac-50">
                    <Image src={garment} alt={current.name} fill sizes="80px" className="object-cover" />
                  </div>
                  <div className="text-sm">
                    <p className="font-medium text-plum-900">Trying on</p>
                    <p className="text-plum-900/70">{current.name}</p>
                  </div>
                </div>
                <div>
                  <p className="text-sm font-medium text-plum-900">For the most realistic result</p>
                  <ul className="mt-2 grid gap-1.5 text-sm text-plum-900/70">
                    {["Full-length photo, head to toe", "Stand straight, facing the camera", "Good light, plain background", "Fitted clothes work best – just you in the frame"].map((t) => (
                      <li key={t} className="flex items-start gap-2"><Check className="mt-0.5 size-4 shrink-0 text-plum-600" /> {t}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-2xl border border-lilac-200 bg-lilac-50/60 p-4 text-xs leading-relaxed text-plum-900/80">
                  <p className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-plum-900"><ShieldCheck className="size-4 text-plum-600" /> Your privacy</p>
                  Your photo is resized on your device and sent securely (HTTPS) to our AI try-on partner only to create this preview. <b>We do not save it on our servers</b>, never use it for marketing, and never show it publicly. You can delete it any time. <Link href="/privacy#try-on" className="underline" target="_blank">Read the full policy</Link>.
                </div>
                <label className="flex items-start gap-2.5 text-sm">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 accent-plum-700" />
                  <span>I confirm this is my photo (or I have permission) and I agree to it being processed for virtual try-on.</span>
                </label>
                <label className="flex items-start gap-2.5 text-sm text-plum-900/70">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="mt-0.5 size-4 accent-plum-700" />
                  <span>Remember my photo <b>on this device only</b> so I can try other outfits quickly.</span>
                </label>
                {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
                <button disabled={!photo || !consent} onClick={() => run(current)} className="btn-primary w-full py-3.5">
                  <Sparkles className="size-4" /> Try It On
                </button>
              </div>
            </div>
          )}

          {phase === "processing" && (
            <div className="grid place-items-center py-10 text-center">
              <div className="relative">
                <div className="relative h-72 w-52 overflow-hidden rounded-2xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {photo && <img src={photo} alt="" className="h-full w-full object-cover opacity-60 blur-[2px]" />}
                  <div className="absolute inset-x-0 h-24 animate-[scan_2.2s_ease-in-out_infinite] bg-gradient-to-b from-transparent via-lilac-300/60 to-transparent" />
                </div>
                <div className="absolute -right-8 -top-6 h-24 w-20 overflow-hidden rounded-xl shadow-xl ring-4 ring-white">
                  <Image src={garment} alt="" fill sizes="80px" className="object-cover" />
                </div>
              </div>
              <Loader2 className="mt-8 size-6 animate-spin text-plum-600" />
              <p className="mt-3 font-display text-2xl text-plum-900">{STEPS[step]}…</p>
              <p className="mt-1 text-sm text-plum-900/60">This usually takes 10–40 seconds.</p>
              <style>{`@keyframes scan{0%{top:-25%}50%{top:85%}100%{top:-25%}}`}</style>
            </div>
          )}

          {phase === "error" && (
            <div className="grid place-items-center py-14 text-center">
              <AlertTriangle className="size-10 text-amber-500" />
              <p className="mt-4 max-w-md text-plum-900">{error}</p>
              <div className="mt-6 flex gap-3">
                <button onClick={() => setPhase("upload")} className="btn-outline">Change photo</button>
                <button onClick={() => run(current)} className="btn-primary"><RefreshCw className="size-4" /> Try again</button>
              </div>
            </div>
          )}

          {phase === "result" && photo && (
            <div className="space-y-6">
              {demo && (
                <div className="flex gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
                  <AlertTriangle className="size-5 shrink-0" />
                  <p><b>Demo mode – this is not an AI result.</b> The AI try-on service isn&apos;t connected on this site yet (the store owner needs to add a FASHN API key). Below is a side-by-side preview of your photo and the outfit. Once connected, you&apos;ll see the outfit realistically on you here.</p>
                </div>
              )}
              {!demo && result && (
                <div className="flex justify-center gap-2">
                  <button onClick={() => setView("compare")} className={`chip ${view === "compare" ? "chip-active" : ""}`}>Before / After slider</button>
                  <button onClick={() => setView("side")} className={`chip ${view === "side" ? "chip-active" : ""}`}>Side by side</button>
                </div>
              )}
              {!demo && result && view === "compare" ? (
                <div className="mx-auto max-w-md">
                  <CompareSlider before={photo} after={result} />
                </div>
              ) : (
                <div className="mx-auto grid max-w-2xl grid-cols-2 gap-4">
                  <figure>
                    <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-lilac-50">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photo} alt="Your original photo" className="h-full w-full object-contain" />
                    </div>
                    <figcaption className="mt-2 text-center text-xs uppercase tracking-widest text-plum-900/60">Original</figcaption>
                  </figure>
                  <figure>
                    <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-lilac-50 ring-2 ring-plum-500">
                      {result ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={result} alt={`You wearing ${current.name}`} className="h-full w-full object-contain" />
                      ) : (
                        <Image src={garment} alt={current.name} fill sizes="320px" className="object-cover" />
                      )}
                    </div>
                    <figcaption className="mt-2 text-center text-xs uppercase tracking-widest text-plum-900/60">{result ? "Virtual try-on" : "The outfit (demo)"}</figcaption>
                  </figure>
                </div>
              )}
              <p className="text-center text-xs text-plum-900/50">AI previews are a styling guide – actual fit, drape and colour can vary slightly.</p>
              <div className="flex flex-wrap justify-center gap-3">
                {current.id === product.id && onAddToCart ? (
                  <button onClick={() => { onAddToCart(); onClose(); }} className="btn-primary"><ShoppingBag className="size-4" /> Add to bag</button>
                ) : (
                  <Link href={`/product/${current.slug}`} className="btn-primary"><ShoppingBag className="size-4" /> View & buy</Link>
                )}
                <button onClick={download} className="btn-outline"><Download className="size-4" /> Download</button>
                <button onClick={() => setPhase("upload")} className="btn-ghost"><RefreshCw className="size-4" /> New photo</button>
                <button onClick={deletePhoto} className="btn-ghost text-red-600 hover:bg-red-50"><Trash2 className="size-4" /> Delete my photo</button>
              </div>
              {alternatives.length > 0 && (
                <div>
                  <p className="eyebrow mb-3 text-center">Try another outfit with the same photo</p>
                  <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
                    {alternatives.filter((a) => a.id !== current.id).slice(0, 10).map((a) => (
                      <button key={a.id} onClick={() => run(a)} className="group w-24 shrink-0 text-left">
                        <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-lilac-50 ring-1 ring-lilac-100 transition group-hover:ring-2 group-hover:ring-plum-500">
                          <Image src={productImage(a.images, a.tryOnImageIndex)} alt={a.name} fill sizes="96px" className="object-cover" />
                        </div>
                        <p className="mt-1 line-clamp-2 text-[11px] text-plum-900/80">{a.name}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Resize to max 1280px, convert to JPEG. Re-encoding via canvas also strips EXIF/GPS metadata. */
async function normalise(file: File): Promise<string> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" } as ImageBitmapOptions);
  const max = 1280;
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c.toDataURL("image/jpeg", 0.9);
}

/** Demo-mode download: a labelled side-by-side card (explicitly not an AI result). */
async function demoCard(photo: string, garment: string, name: string): Promise<string> {
  const load = (src: string) =>
    new Promise<HTMLImageElement>((res, rej) => {
      const i = new window.Image();
      i.crossOrigin = "anonymous";
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = src.startsWith("http") ? `/_next/image?url=${encodeURIComponent(src)}&w=828&q=80` : src;
    });
  const [a, b] = await Promise.all([load(photo), load(garment)]);
  const W = 1200, H = 900, pad = 40, cw = (W - pad * 3) / 2, ch = H - 220;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d")!;
  x.fillStyle = "#fbf9f7";
  x.fillRect(0, 0, W, H);
  const draw = (im: HTMLImageElement, dx: number) => {
    const s = Math.max(cw / im.width, ch / im.height);
    const sw = cw / s, sh = ch / s;
    x.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, dx, 120, cw, ch);
  };
  draw(a, pad);
  draw(b, pad * 2 + cw);
  x.fillStyle = "#2e1645";
  x.font = "600 40px Georgia";
  x.fillText("APARNA COLLECTIONS", pad, 70);
  x.font = "22px sans-serif";
  x.fillText(`Me  +  ${name}`, pad, 105);
  x.fillStyle = "#b45309";
  x.fillText("Demo preview – not an AI try-on result", pad, H - 40);
  return c.toDataURL("image/jpeg", 0.9);
}
