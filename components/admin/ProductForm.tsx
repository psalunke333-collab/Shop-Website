"use client";

import Image from "next/image";
import Link from "next/link";
import { startTransition, useActionState, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, Camera, ChevronDown, Eye, ImagePlus, Loader2, MessageCircle, Plus, RefreshCw, Sparkles, Star, Trash2 } from "lucide-react";
import { quickAddCategory, saveProduct } from "@/app/admin/actions";
import type { Category, Product, ProductColor } from "@/lib/types";
import { COLLECTIONS } from "@/lib/site";
import { inr } from "@/lib/format";
import { onRequest, priceProblem, resolvePrices, variantQty, vkey } from "@/lib/variants";
import { ASK_LINE } from "@/lib/product-input-shared";
import { uploadPhoto } from "./uploadPhoto";
import { FormMsg } from "./ui";
import { TRYON_ENABLED } from "@/lib/features";

type Lite = { id: string; name: string };
type Photo = { id: string; url?: string; preview: string; status: "uploading" | "done" | "error"; error?: string };

const MAX_PHOTOS = 12;
const uid = () => Math.random().toString(36).slice(2, 10);

/** Short code for a subcategory, used to suggest product codes: kurtis → KUR, co-ord-sets → COS. */
function codePrefix(slug: string) {
  const parts = slug.split("-").filter(Boolean);
  const raw = parts.length > 1 ? parts.map((p) => p[0]).join("") + (parts[0][1] ?? "") : slug.slice(0, 3);
  return raw.toUpperCase().slice(0, 3) || "PRD";
}

export default function ProductForm({
  p,
  categories,
  sizeOptions,
  colorOptions,
  allProducts,
  existingSkus,
}: {
  p?: Product;
  categories: Category[];
  sizeOptions: string[];
  colorOptions: ProductColor[];
  allProducts: Lite[];
  existingSkus: string[];
}) {
  const [state, action, pending] = useActionState(saveProduct, null);
  const [audience, setAudience] = useState<"ladies" | "kids">(p?.audience ?? "ladies");
  const [categorySlug, setCategorySlug] = useState(p?.categorySlug ?? "");
  const [sku, setSku] = useState(p?.sku ?? "");
  const [status, setStatus] = useState<"active" | "inactive">(p?.status ?? "active");

  // photos
  const [photos, setPhotos] = useState<Photo[]>(() => (p?.images ?? []).map((url) => ({ id: uid(), url, preview: url, status: "done" })));
  const [tryId, setTryId] = useState<string | null>(null); // null = keep the saved try-on photo
  const [dragId, setDragId] = useState<string | null>(null);
  const replaceFor = useRef<string | null>(null);
  const replaceInput = useRef<HTMLInputElement>(null);

  // prices
  // a "Price on request" product has no real price yet: start with empty boxes, not 0
  const noPrice = !p || p.priceOnRequest || !p.price;
  // "Ask for the price": publish without a price; customers ask on WhatsApp
  const [askPrice, setAskPrice] = useState(!!p && onRequest(p));
  const [mrp, setMrp] = useState(noPrice ? "" : String(p.price));
  const [selling, setSelling] = useState(noPrice ? "" : String(p.sellingPrice ?? p.salePrice ?? p.price));
  const [discount, setDiscount] = useState(p?.discountPrice ? String(p.discountPrice) : "");

  // sizes, colours, stock
  const [sizes, setSizes] = useState<string[]>(p?.sizes ?? []);
  const [colors, setColors] = useState<ProductColor[]>(p?.colors ?? []);
  const [stock, setStock] = useState<Record<string, number>>(() => {
    if (!p) return {};
    const s: Record<string, number> = {};
    for (const c of p.colors.length ? p.colors.map((x) => x.name) : [""]) for (const z of p.sizes) s[vkey(c, z)] = variantQty(p, c, z);
    return s;
  });
  const [customSize, setCustomSize] = useState("");
  const [custom, setCustom] = useState({ name: "", hex: "#8459b8" });
  const [fillAll, setFillAll] = useState("");
  const [more, setMore] = useState(false);

  const [catList, setCatList] = useState(categories);
  const cats = useMemo(() => catList.filter((c) => c.audience === audience), [catList, audience]);
  const [newCat, setNewCat] = useState<string | null>(null); // null = box closed
  const [catBusy, setCatBusy] = useState(false);
  const [catErr, setCatErr] = useState("");
  const addCategory = async () => {
    setCatBusy(true);
    setCatErr("");
    try {
      const r = await quickAddCategory(newCat ?? "", audience);
      if (r.error || !r.category) return setCatErr(r.error ?? "Couldn't add it. Please try again.");
      const c = r.category;
      setCatList((cur) => (cur.some((x) => x.id === c.id) ? cur : [...cur, { ...c, sort: 999 }]));
      setCategorySlug(c.slug);
      setNewCat(null);
    } catch {
      setCatErr("Couldn't add it. Please check the internet and try again.");
    } finally {
      setCatBusy(false);
    }
  };
  // kids' sizes are ages ("2-3Y"); show the ones that fit the chosen category, plus anything already selected
  const sizeList = useMemo(() => {
    const fits = sizeOptions.filter((s) => s === "Free Size" || (audience === "kids") === /\d\s*[YM]$/i.test(s));
    return Array.from(new Set([...fits, ...sizes]));
  }, [sizeOptions, sizes, audience]);
  const colorList = useMemo(() => [...colorOptions, ...colors.filter((c) => !colorOptions.some((o) => o.name === c.name))], [colorOptions, colors]);

  /* ── photos ── */
  const done = photos.filter((ph) => ph.status === "done" && ph.url);
  const uploading = photos.some((ph) => ph.status === "uploading");
  const tryIndex = Math.max(0, tryId ? done.findIndex((ph) => ph.id === tryId) : p ? Math.min(p.tryOnImageIndex, done.length - 1) : 0);

  const startUpload = (id: string, file: File) => {
    uploadPhoto(file)
      .then((url) => setPhotos((list) => list.map((ph) => (ph.id === id ? { ...ph, url, status: "done", error: undefined } : ph))))
      .catch((e: Error) => setPhotos((list) => list.map((ph) => (ph.id === id ? { ...ph, status: "error", error: e.message } : ph))));
  };

  const addFiles = (files: FileList | File[] | null) => {
    const list = Array.from(files ?? []);
    const room = MAX_PHOTOS - photos.length;
    const take = list.slice(0, Math.max(0, room));
    const added = take.map((file) => ({ file, ph: { id: uid(), preview: URL.createObjectURL(file), status: "uploading" as const } }));
    setPhotos((cur) => [...cur, ...added.map((a) => a.ph)]);
    added.forEach((a) => startUpload(a.ph.id, a.file));
    if (list.length > take.length) alert(`You can add up to ${MAX_PHOTOS} photos per product.`);
  };

  const replacePhoto = (file: File | undefined) => {
    const id = replaceFor.current;
    replaceFor.current = null;
    if (!file || !id) return;
    setPhotos((list) => list.map((ph) => (ph.id === id ? { ...ph, preview: URL.createObjectURL(file), url: undefined, status: "uploading", error: undefined } : ph)));
    startUpload(id, file);
  };

  const move = (i: number, j: number) => {
    if (j < 0 || j >= photos.length || i === j) return;
    setPhotos((list) => {
      const next = [...list];
      const [x] = next.splice(i, 1);
      next.splice(j, 0, x);
      return next;
    });
  };

  /* ── sizes / colours / stock ── */
  const colorNames = colors.length ? colors.map((c) => c.name) : [""];
  const setQty = (c: string, s: string, v: string) => setStock((cur) => ({ ...cur, [vkey(c, s)]: Math.max(0, Math.floor(Number(v) || 0)) }));
  const totalPieces = colorNames.reduce((t, c) => t + sizes.reduce((u, s) => u + (stock[vkey(c, s)] ?? 0), 0), 0);
  const toggleSize = (s: string) => setSizes((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : sizeList.filter((x) => x === s || cur.includes(x))));
  const toggleColor = (c: ProductColor) => setColors((cur) => (cur.some((x) => x.name === c.name) ? cur.filter((x) => x.name !== c.name) : [...cur, c]));

  /* ── prices ── */
  const nMrp = Number(mrp) || 0;
  const nSelling = selling === "" ? null : Number(selling);
  const nDiscount = discount === "" ? null : Number(discount);
  const priceErr = askPrice || mrp === "" ? null : priceProblem(nMrp, nSelling, nDiscount);
  const pays = !askPrice && nMrp > 0 && !priceErr ? resolvePrices(nMrp, nSelling, nDiscount) : null;
  const payAmount = pays ? pays.salePrice ?? pays.price : 0;
  const offPct = pays && pays.salePrice ? Math.round(((nMrp - pays.salePrice) / nMrp) * 100) : 0;

  /* ── product code ── */
  const skuTaken = !!sku && existingSkus.some((x) => x.toUpperCase() === sku.trim().toUpperCase() && x.toUpperCase() !== (p?.sku ?? "").toUpperCase());
  const suggestSku = () => {
    const prefix = `AC-${codePrefix(categorySlug || (audience === "kids" ? "kids" : "ladies"))}-`;
    const used = new Set(existingSkus.map((x) => x.toUpperCase()));
    let n = existingSkus.filter((x) => x.toUpperCase().startsWith(prefix)).length + 1;
    while (used.has(`${prefix}${String(n).padStart(3, "0")}`)) n++;
    setSku(`${prefix}${String(n).padStart(3, "0")}`);
  };

  const missing: string[] = [];
  if (!done.length) missing.push("at least one photo");
  if (!sizes.length) missing.push("sizes");
  if (!colors.length) missing.push("colours");
  const isNew = !p;
  const submitLabel = status === "active" ? (isNew ? "PUBLISH" : "Save & update website") : isNew ? "Save as Inactive (hidden)" : "Save (hidden from website)";

  return (
    <form
      // submit manually: a form `action` makes React clear every typed-in field after the save, which would lose the owner's work on a validation error
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="grid gap-6 pb-28 xl:grid-cols-[1fr_360px] xl:pb-0"
    >
      <input type="hidden" name="id" value={p?.id ?? ""} />
      <input type="hidden" name="images" value={JSON.stringify(done.map((ph) => ph.url))} />
      <input type="hidden" name="tryOnImageIndex" value={tryIndex} />
      <input type="hidden" name="sizes" value={JSON.stringify(sizes)} />
      <input type="hidden" name="colors" value={JSON.stringify(colors)} />
      <input type="hidden" name="variantStock" value={JSON.stringify(stock)} />
      <input type="hidden" name="status" value={status} />
      <input ref={replaceInput} type="file" accept="image/*" hidden onChange={(e) => { replacePhoto(e.target.files?.[0]); e.target.value = ""; }} />

      <div className="min-w-0 space-y-6">
        {/* 1. Photos */}
        <Box step={1} title="Product photos" sub={`Add up to ${MAX_PHOTOS} photos from your phone or computer. The first photo is the main photo customers see.`}>
          <div
            className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5"
            onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) e.preventDefault(); }}
            onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); addFiles(e.dataTransfer.files); } }}
          >
            {photos.map((ph, i) => (
              <div
                key={ph.id}
                draggable={ph.status === "done"}
                onDragStart={() => setDragId(ph.id)}
                onDragOver={(e) => { if (dragId) e.preventDefault(); }}
                onDrop={(e) => { if (!dragId) return; e.preventDefault(); move(photos.findIndex((x) => x.id === dragId), i); setDragId(null); }}
                onDragEnd={() => setDragId(null)}
                className={`relative overflow-hidden rounded-xl border bg-white ${i === 0 ? "border-plum-600 ring-2 ring-plum-600/30" : "border-lilac-200"} ${dragId === ph.id ? "opacity-40" : ""}`}
              >
                <div className="relative aspect-[3/4] bg-lilac-50">
                  {ph.status === "done" && ph.url && !ph.preview.startsWith("blob:") ? (
                    <Image src={ph.url} alt={`Photo ${i + 1}`} fill sizes="200px" className="object-cover" />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={ph.preview} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
                  )}
                  {ph.status === "uploading" && <div className="absolute inset-0 grid place-items-center bg-white/60"><span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium shadow"><Loader2 className="size-3.5 animate-spin" /> Uploading…</span></div>}
                  {ph.status === "error" && <div className="absolute inset-0 grid place-items-center bg-red-50/90 p-2 text-center text-[11px] text-red-700"><span><AlertCircle className="mx-auto mb-1 size-4" />{ph.error}</span></div>}
                  {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-md bg-plum-800 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white">MAIN PHOTO</span>}
                  {TRYON_ENABLED && tryIndex === done.findIndex((d) => d.id === ph.id) && ph.status === "done" && <span title="Used for AI try-on" className="absolute right-1.5 top-1.5 rounded-md bg-white/90 p-1 text-plum-700"><Sparkles className="size-3.5" /></span>}
                </div>
                <div className="grid grid-cols-4 border-t border-lilac-100 text-plum-800">
                  <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} aria-label="Move earlier" title="Move earlier" className="grid place-items-center py-2 hover:bg-lilac-50 disabled:opacity-25"><ArrowLeft className="size-4" /></button>
                  <button type="button" onClick={() => { replaceFor.current = ph.id; replaceInput.current?.click(); }} aria-label="Replace photo" title="Replace photo" className="grid place-items-center py-2 hover:bg-lilac-50"><RefreshCw className="size-4" /></button>
                  <button type="button" onClick={() => setPhotos((list) => list.filter((x) => x.id !== ph.id))} aria-label="Delete photo" title="Delete photo" className="grid place-items-center py-2 text-red-600 hover:bg-red-50"><Trash2 className="size-4" /></button>
                  <button type="button" onClick={() => move(i, i + 1)} disabled={i === photos.length - 1} aria-label="Move later" title="Move later" className="grid place-items-center py-2 hover:bg-lilac-50 disabled:opacity-25"><ArrowRight className="size-4" /></button>
                </div>
                {i > 0 && ph.status === "done" && (
                  <button type="button" onClick={() => move(i, 0)} className="w-full border-t border-lilac-100 py-1.5 text-[11px] font-medium text-plum-700 hover:bg-lilac-50"><Star className="mr-1 inline size-3" />Make main photo</button>
                )}
              </div>
            ))}
            {photos.length < MAX_PHOTOS && (
              <div className="grid aspect-[3/4] grid-rows-2 gap-2">
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-plum-500/50 bg-lilac-50/50 p-2 text-center text-xs font-medium text-plum-800 hover:bg-lilac-50">
                  <ImagePlus className="mb-1 size-6" /> Choose photos
                  <span className="mt-0.5 font-normal text-plum-900/50">gallery or computer</span>
                  <input type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
                </label>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-lilac-300 p-2 text-center text-xs font-medium text-plum-800 hover:bg-lilac-50">
                  <Camera className="mb-1 size-6" /> Take a photo
                  <input type="file" accept="image/*" capture="environment" hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
                </label>
              </div>
            )}
          </div>
          <p className="mt-3 text-xs text-plum-900/55">Tip: use the arrows (or drag on a computer) to change the order. <RefreshCw className="inline size-3" /> replaces a photo, <Trash2 className="inline size-3" /> deletes it. Photos upload as soon as you add them and appear on the website when you publish.</p>
          {TRYON_ENABLED && done.length > 1 && (
            <div className="mt-3">
              <span className="label">Photo for AI virtual try-on</span>
              <div className="flex flex-wrap gap-2">
                {done.map((ph, i) => (
                  <button type="button" key={ph.id} onClick={() => setTryId(ph.id)} className={`relative size-12 overflow-hidden rounded-lg ring-2 ${tryIndex === i ? "ring-plum-600" : "ring-transparent"}`} aria-label={`Use photo ${i + 1} for try-on`}>
                    <Image src={ph.url!} alt="" fill sizes="48px" className="object-cover" />
                  </button>
                ))}
              </div>
              <p className="mt-1 text-xs text-plum-900/50">Pick a clear, front-facing photo of the garment.</p>
            </div>
          )}
        </Box>

        {/* 2. Details */}
        <Box step={2} title="Product details">
          <div className="grid gap-4 sm:grid-cols-2">
            <F label="Product name *" wide><input name="name" required minLength={3} maxLength={120} defaultValue={p?.name} className="input" placeholder="e.g. Cotton Printed Kurti" /></F>
            <div className="sm:col-span-2">
              <span className="label">Category *</span>
              <div className="grid grid-cols-2 gap-2">
                {(["ladies", "kids"] as const).map((a) => (
                  <label key={a} className={`cursor-pointer rounded-xl border-2 px-4 py-3 text-center text-sm font-medium transition ${audience === a ? "border-plum-700 bg-lilac-50 text-plum-900" : "border-lilac-200 text-plum-900/70"}`}>
                    <input type="radio" name="audience" value={a} checked={audience === a} onChange={() => { setAudience(a); setCategorySlug(""); }} className="sr-only" />
                    {a === "ladies" ? "Ladies Wear" : "Kids Wear"}
                  </label>
                ))}
              </div>
            </div>
            <F label="Subcategory *">
              <select name="categorySlug" required value={categorySlug} onChange={(e) => setCategorySlug(e.target.value)} className="input">
                <option value="">Choose…</option>
                {cats.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
              </select>
              {newCat === null ? (
                <button type="button" onClick={() => { setNewCat(""); setCatErr(""); }} className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-plum-700 underline-offset-2 hover:underline">
                  <Plus className="size-3.5" /> New subcategory under {audience === "ladies" ? "Ladies Wear" : "Kids Wear"}
                </button>
              ) : (
                <div className="mt-2 rounded-xl border border-lilac-200 bg-lilac-50/60 p-2">
                  <div className="flex gap-2">
                    <input
                      autoFocus
                      value={newCat}
                      onChange={(e) => setNewCat(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (!catBusy) addCategory(); } }}
                      maxLength={40}
                      className="input py-2"
                      placeholder={audience === "kids" ? "e.g. Newborn" : "e.g. Palazzos"}
                      aria-label="New subcategory name"
                    />
                    <button type="button" disabled={catBusy} onClick={addCategory} className="btn-primary shrink-0 px-3 py-2 text-xs">{catBusy ? <Loader2 className="size-4 animate-spin" /> : "Add"}</button>
                    <button type="button" onClick={() => setNewCat(null)} className="shrink-0 px-2 text-xs text-plum-900/60">Cancel</button>
                  </div>
                  {catErr && <p className="mt-1 text-xs text-red-600">{catErr}</p>}
                  <p className="mt-1 text-[11px] text-plum-900/50">Photo and order can be changed later under <Link href="/admin/categories" className="underline">Categories</Link>.</p>
                </div>
              )}
            </F>
            <F label="Product code / SKU *">
              <div className="flex gap-2">
                <input name="sku" required value={sku} onChange={(e) => setSku(e.target.value.toUpperCase().replace(/[^A-Z0-9-_]/g, ""))} maxLength={40} className={`input uppercase ${skuTaken ? "border-red-300 bg-red-50" : ""}`} placeholder="e.g. AC-KUR-001" />
                <button type="button" onClick={suggestSku} className="btn-outline shrink-0 px-3 py-2 text-xs">Suggest</button>
              </div>
              {skuTaken && <span className="mt-1 block text-xs text-red-600">This code is already used by another product.</span>}
            </F>
            <F label="Description *" wide><textarea name="description" required minLength={10} maxLength={3000} rows={4} defaultValue={p?.description} className="input" placeholder="Fabric, fit, occasion, what's special about it…" /></F>
            <F label="Fabric & care – one per line (optional)" wide><textarea name="details" rows={3} defaultValue={p?.details.filter((d) => !ASK_LINE.test(d)).join("\n")} className="input" placeholder={"Fabric: Cotton\nCalf length\nHand wash cold"} /></F>
          </div>
        </Box>

        {/* 3. Price */}
        <Box step={3} title="Price">
          <input type="hidden" name="priceOnRequest" value={askPrice ? "on" : ""} />
          <div className="mb-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setAskPrice(false)} aria-pressed={!askPrice} className={`rounded-xl border-2 px-3 py-3 text-sm font-medium transition ${!askPrice ? "border-plum-700 bg-lilac-50 text-plum-900" : "border-lilac-200 text-plum-900/70"}`}>
              ₹ Enter the price
            </button>
            <button type="button" onClick={() => setAskPrice(true)} aria-pressed={askPrice} className={`flex items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-3 text-sm font-medium transition ${askPrice ? "border-plum-700 bg-lilac-50 text-plum-900" : "border-lilac-200 text-plum-900/70"}`}>
              <MessageCircle className="size-4" /> Ask for the price
            </button>
          </div>
          {askPrice ? (
            <p className="rounded-xl bg-lilac-50 px-4 py-3 text-sm text-plum-900/80">
              Customers will see <b>&ldquo;Price on request&rdquo;</b> and an <b>Ask on WhatsApp</b> button instead of Add to Bag. You can add the price any time later by editing this product.
            </p>
          ) : (
          <>
          <div className="grid gap-4 sm:grid-cols-3">
            <F label="Original price (MRP) ₹ *"><input type="number" inputMode="numeric" name="price" required min={1} value={mrp} onChange={(e) => setMrp(e.target.value)} className="input" placeholder="1999" /></F>
            <F label="Selling price ₹ *"><input type="number" inputMode="numeric" name="sellingPrice" required min={1} value={selling} onChange={(e) => setSelling(e.target.value)} className="input" placeholder="1499" /></F>
            <F label="Discount price ₹ (optional)"><input type="number" inputMode="numeric" name="discountPrice" min={1} value={discount} onChange={(e) => setDiscount(e.target.value)} className="input" placeholder="1299" /></F>
          </div>
          <p className="mt-2 text-xs text-plum-900/55">Customers pay the <b>discount price</b> when you enter one, otherwise the <b>selling price</b>. The original price is shown crossed out.</p>
          {priceErr && <p className="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-700">{priceErr}</p>}
          {pays && (
            <p className="mt-3 flex flex-wrap items-baseline gap-2 rounded-xl bg-lilac-50 px-4 py-3 text-sm">
              Customers see: <b className="text-lg text-plum-900">{inr(payAmount)}</b>
              {offPct > 0 && <><s className="text-plum-900/45">{inr(nMrp)}</s><span className="rounded-full bg-plum-800 px-2 py-0.5 text-xs font-semibold text-white">{offPct}% OFF</span></>}
            </p>
          )}
          </>
          )}
        </Box>

        {/* 4. Sizes & colours */}
        <Box step={4} title="Sizes and colours">
          <span className="label">Available sizes *</span>
          <p className="-mt-1 mb-2 text-xs text-plum-900/55">For bags, clutches or one-size items, choose <b>Free Size</b>.</p>
          <div className="flex flex-wrap gap-2">
            {sizeList.map((s) => (
              <button type="button" key={s} onClick={() => toggleSize(s)} aria-pressed={sizes.includes(s)} className={`chip min-w-12 justify-center py-2 ${sizes.includes(s) ? "chip-active" : ""}`}>{s}</button>
            ))}
          </div>
          <div className="mt-2 flex max-w-xs gap-2">
            <input value={customSize} onChange={(e) => setCustomSize(e.target.value)} className="input py-2" placeholder="Other size, e.g. 4XL" aria-label="Other size" maxLength={20} />
            <button type="button" onClick={() => { const s = customSize.trim().replace(/\|/g, ""); if (s && !sizes.includes(s)) setSizes([...sizes, s]); setCustomSize(""); }} className="btn-outline px-4 py-2">Add</button>
          </div>

          <span className="label mt-5">Available colours *</span>
          <div className="flex flex-wrap gap-2">
            {colorList.map((c) => {
              const on = colors.some((x) => x.name === c.name);
              return (
                <button type="button" key={c.name} onClick={() => toggleColor(c)} aria-pressed={on} className={`flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-3 text-xs ${on ? "border-plum-800 bg-plum-800 text-white" : "border-lilac-200 bg-white"}`}>
                  <span className="size-5 rounded-full border border-black/10" style={{ background: c.hex }} />{c.name}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} className="input max-w-[200px] py-2" placeholder="Other colour name" aria-label="Other colour name" maxLength={30} />
            <input type="color" value={custom.hex} onChange={(e) => setCustom({ ...custom, hex: e.target.value })} className="h-10 w-12 rounded-lg border border-lilac-200" aria-label="Pick the colour" />
            <button type="button" onClick={() => { const n = custom.name.trim().replace(/\|/g, ""); if (n && !colors.some((c) => c.name.toLowerCase() === n.toLowerCase())) setColors([...colors, { name: n, hex: custom.hex }]); setCustom({ name: "", hex: "#8459b8" }); }} className="btn-outline px-4 py-2">Add</button>
          </div>
        </Box>

        {/* 5. Stock */}
        <Box step={5} title="Stock for each colour and size" sub="Enter how many pieces you have of each combination. Customers can only buy what's in stock.">
          {!sizes.length || !colors.length ? (
            <p className="rounded-xl bg-lilac-50 p-4 text-sm text-plum-900/70">Select the sizes and colours above first.</p>
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-plum-900/70">Quick fill: set every box to</span>
                <input type="number" min={0} inputMode="numeric" value={fillAll} onChange={(e) => setFillAll(e.target.value)} className="input w-20 py-1.5" aria-label="Pieces for every box" />
                <button type="button" onClick={() => { const n = Math.max(0, Math.floor(Number(fillAll) || 0)); const next = { ...stock }; for (const c of colorNames) for (const s of sizes) next[vkey(c, s)] = n; setStock(next); }} className="btn-outline px-3 py-1.5 text-xs">Apply</button>
              </div>
              <div className="space-y-3">
                {colors.map((c) => {
                  const sum = sizes.reduce((t, s) => t + (stock[vkey(c.name, s)] ?? 0), 0);
                  return (
                    <div key={c.name} className="rounded-xl border border-lilac-100 p-3">
                      <p className="mb-2 flex items-center gap-2 text-sm font-medium"><span className="size-4 rounded-full border border-black/10" style={{ background: c.hex }} />{c.name}<span className="ml-auto text-xs font-normal text-plum-900/50">{sum} pcs</span></p>
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                        {sizes.map((s) => {
                          const v = stock[vkey(c.name, s)] ?? 0;
                          return (
                            <label key={s} className="block">
                              <span className="mb-1 block text-center text-xs font-medium text-plum-900/70">{s}</span>
                              <input type="number" min={0} inputMode="numeric" value={v === 0 ? "" : v} placeholder="0" onChange={(e) => setQty(c.name, s, e.target.value)} aria-label={`${c.name} ${s} pieces`} className={`input px-2 py-2 text-center ${v === 0 ? "bg-lilac-50/60" : ""}`} />
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-right text-sm">Total: <b>{totalPieces}</b> pieces</p>
            </>
          )}
        </Box>
      </div>

      {/* sidebar */}
      <div className="space-y-6">
        <Box step={6} title="Status">
          <div className="grid gap-2">
            {([["active", "Active", "Show on the website"], ["inactive", "Inactive", "Hide from customers"]] as const).map(([v, label, sub]) => (
              <button type="button" key={v} onClick={() => setStatus(v)} aria-pressed={status === v} className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition ${status === v ? (v === "active" ? "border-green-600 bg-green-50" : "border-plum-700 bg-lilac-50") : "border-lilac-200"}`}>
                <span className={`size-3 rounded-full ${v === "active" ? "bg-green-500" : "bg-plum-900/30"}`} />
                <span><b className="block text-sm">{label}</b><span className="text-xs text-plum-900/60">{sub}</span></span>
              </button>
            ))}
          </div>
        </Box>

        <section className="rounded-2xl border border-lilac-100 bg-white">
          <button type="button" onClick={() => setMore((m) => !m)} className="flex w-full items-center justify-between p-5 text-sm font-semibold uppercase tracking-wider text-plum-900" aria-expanded={more}>
            More options (optional) <ChevronDown className={`size-4 transition ${more ? "rotate-180" : ""}`} />
          </button>
          <div className={`${more ? "" : "hidden"} space-y-5 border-t border-lilac-100 p-5`}>
            <div>
              <p className="label">Show in</p>
              <div className="space-y-2 text-sm">
                <label className="flex items-center gap-2"><input type="checkbox" name="isNew" defaultChecked={p?.isNew ?? true} className="accent-plum-700" /> New Arrivals</label>
                <label className="flex items-center gap-2"><input type="checkbox" name="isTrending" defaultChecked={p?.isTrending} className="accent-plum-700" /> Trending</label>
                <label className="flex items-center gap-2"><input type="checkbox" name="isBestSeller" defaultChecked={p?.isBestSeller} className="accent-plum-700" /> Best Sellers</label>
              </div>
            </div>
            <div>
              <p className="label">Festive & seasonal collections</p>
              <div className="flex flex-wrap gap-x-3 gap-y-2">
                {[...COLLECTIONS.map((c) => [c.slug, c.name]), ["daily", "Daily wear"]].map(([slug, name]) => (
                  <label key={slug} className="flex items-center gap-1.5 text-xs"><input type="checkbox" name="tags" value={slug} defaultChecked={p?.tags.includes(slug)} className="accent-plum-700" />{name}</label>
                ))}
              </div>
            </div>
            {TRYON_ENABLED ? (
            <div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="tryOnEnabled" defaultChecked={p?.tryOnEnabled ?? true} className="accent-plum-700" /> AI “Try It On” button</label>
              <select name="tryOnCategory" defaultValue={p?.tryOnCategory ?? "auto"} className="input mt-2" aria-label="Garment type for try-on">
                <option value="auto">Garment type: auto-detect</option><option value="tops">Top / kurti / blouse</option><option value="bottoms">Bottom / palazzo / skirt</option><option value="one-pieces">Full outfit (saree, gown, dress)</option>
              </select>
            </div>
            ) : (
              <>
                {/* Try-on is switched off: keep the saved choice so it comes back unchanged if re-enabled. */}
                {(p?.tryOnEnabled ?? true) && <input type="hidden" name="tryOnEnabled" value="on" />}
                <input type="hidden" name="tryOnCategory" value={p?.tryOnCategory ?? "auto"} />
              </>
            )}
            <div>
              <p className="label">Frequently bought together</p>
              <select name="fbt" multiple defaultValue={p?.frequentlyBoughtWith} className="input h-32">
                {allProducts.filter((x) => x.id !== p?.id).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
              <p className="mt-1 text-xs text-plum-900/50">Hold Ctrl / ⌘ to select several.</p>
            </div>
            <F label="Web address (optional)"><input name="slug" defaultValue={p?.slug} className="input" placeholder="made from the name" /></F>
          </div>
        </section>

        {/* publish bar: fixed at the bottom on phones, in the sidebar on large screens */}
        <div className="fixed inset-x-0 bottom-0 z-30 space-y-2 border-t border-lilac-100 bg-white/95 p-3 shadow-[0_-8px_24px_rgba(46,22,69,0.12)] backdrop-blur xl:sticky xl:bottom-4 xl:rounded-2xl xl:border xl:p-4">
          <FormMsg state={state} />
          {missing.length > 0 && !uploading && <p className="text-center text-xs text-plum-900/60">Still needed: {missing.join(", ")}</p>}
          {uploading && <p className="text-center text-xs text-plum-900/60">Waiting for photos to finish uploading…</p>}
          <div className="flex gap-2">
            {p && (
              <Link href={`/product/${p.slug}`} target="_blank" className="btn-outline px-4" title="Preview on website"><Eye className="size-4" /><span className="hidden sm:inline">Preview</span></Link>
            )}
            <button disabled={pending || uploading || skuTaken || !!priceErr} className={`btn-primary flex-1 py-3.5 text-base tracking-wide ${status === "active" ? "" : "bg-plum-600"}`}>
              {pending && <Loader2 className="size-4 animate-spin" />}{pending ? "Saving…" : submitLabel}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

function Box({ step, title, sub, children }: { step?: number; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-lilac-100 bg-white p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-plum-900">
        {step && <span className="grid size-6 place-items-center rounded-full bg-plum-800 text-xs text-white">{step}</span>}
        {title}
      </h2>
      {sub && <p className="mt-1 text-xs text-plum-900/60">{sub}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function F({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return <label className={`block ${wide ? "sm:col-span-2" : ""}`}><span className="label">{label}</span>{children}</label>;
}

