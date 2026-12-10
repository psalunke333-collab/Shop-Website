"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, ImagePlus, Loader2, RotateCcw, Upload, XCircle } from "lucide-react";
import { uploadPhoto } from "./uploadPhoto";

type Product = { sku: string; name: string; category: string; rows: number[]; variants: number; totalStock: number; price: number | null; status: "active" | "inactive"; action: "create" | "update"; imageLinks: number; errors: string[]; ready: boolean };
type Issue = { row: number; sku?: string; message: string };
type Report = { products: Product[]; issues: Issue[]; warnings: Issue[]; rowCount: number };
type Done = { created: { id: string; sku: string; name: string; slug: string }[]; updated: { id: string; sku: string; name: string; slug: string }[]; skipped: number };

/** Photos are matched to products by file name: AC-KUR-101.jpg, AC-KUR-101-2.jpg, AC-KUR-101_3.png, "AC-KUR-101 (4).jpg". */
function matchPhotos(files: File[], skus: string[]) {
  const sorted = [...skus].sort((a, b) => b.length - a.length); // longest code first
  const map: Record<string, { file: File; order: number }[]> = {};
  const unmatched: File[] = [];
  for (const file of files) {
    const base = file.name.replace(/\.[^.]+$/, "").trim().toUpperCase().replace(/\s+/g, " ");
    let hit: { sku: string; order: number } | null = null;
    for (const sku of sorted) {
      if (base === sku) { hit = { sku, order: 1 }; break; }
      if (base.startsWith(sku)) {
        const m = base.slice(sku.length).match(/^\s*[-_ ]\s*\(?(\d{1,2})\)?$|^\s*\((\d{1,2})\)$/);
        if (m) { hit = { sku, order: Number(m[1] ?? m[2]) }; break; }
      }
    }
    if (hit) (map[hit.sku] ??= []).push({ file, order: hit.order });
    else unmatched.push(file);
  }
  for (const k of Object.keys(map)) map[k].sort((a, b) => a.order - b.order || a.file.name.localeCompare(b.file.name));
  return { map, unmatched };
}

const csvCell = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;

export default function BulkUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [photos, setPhotos] = useState<File[]>([]);
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState<"" | "check" | "import">("");
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState<Done | null>(null);

  const matched = useMemo(() => (report ? matchPhotos(photos, report.products.map((p) => p.sku)) : { map: {}, unmatched: photos }), [photos, report]);
  const ready = report?.products.filter((p) => p.ready) ?? [];
  const broken = report?.products.filter((p) => !p.ready) ?? [];
  // the server can't see the photos chosen here, so drop its "no photos" note where photos were matched
  const warnings = report?.warnings.filter((w) => !(w.message.startsWith("No photos yet") && w.sku && matched.map[w.sku]?.length)) ?? [];

  const reset = () => { setFile(null); setPhotos([]); setReport(null); setDone(null); setError(""); setProgress(""); };

  const check = async (f = file) => {
    if (!f) return;
    setBusy("check");
    setError("");
    setReport(null);
    setDone(null);
    const fd = new FormData();
    fd.set("file", f);
    const r = await fetch("/api/admin/bulk/check", { method: "POST", body: fd }).catch(() => null);
    const d = r ? await r.json().catch(() => ({})) : {};
    setBusy("");
    if (!r?.ok) return setError(d.error ?? "Couldn't check the file – please try again.");
    setReport(d as Report);
  };

  const runImport = async () => {
    if (!file || !report) return;
    setBusy("import");
    setError("");
    try {
      // 1) upload the matched photos of the products that will be imported
      const urls: Record<string, string[]> = {};
      const jobs = ready.flatMap((p) => (matched.map[p.sku] ?? []).map((m) => ({ sku: p.sku, file: m.file })));
      let n = 0;
      for (const job of jobs) {
        setProgress(`Uploading photos… ${++n} of ${jobs.length}`);
        (urls[job.sku] ??= []).push(await uploadPhoto(job.file));
      }
      // 2) import
      setProgress("Saving products…");
      const fd = new FormData();
      fd.set("file", file);
      fd.set("photos", JSON.stringify(urls));
      const r = await fetch("/api/admin/bulk/import", { method: "POST", body: fd });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error ?? "Import failed – please try again.");
      setDone(d as Done);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed");
    } finally {
      setBusy("");
      setProgress("");
    }
  };

  const errorReport = () => {
    if (!report) return;
    const lines = [["Row", "Product Code", "Problem"].map(csvCell).join(","), ...report.issues.map((i) => [i.row, i.sku ?? "", i.message].map(csvCell).join(","))];
    const url = URL.createObjectURL(new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `error-report-${file?.name.replace(/\.[^.]+$/, "") ?? "products"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (done) {
    return (
      <div className="space-y-4 rounded-2xl border border-green-200 bg-green-50 p-6">
        <p className="flex items-center gap-2 text-lg font-semibold text-green-900"><CheckCircle2 className="size-6 text-green-600" /> Import finished</p>
        <p className="text-sm text-green-900">{done.created.length} new product{done.created.length === 1 ? "" : "s"} added, {done.updated.length} updated{done.skipped ? `, ${done.skipped} skipped because of mistakes` : ""}. Active products are already on your website.</p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {[...done.created.map((p) => ({ ...p, t: "New" })), ...done.updated.map((p) => ({ ...p, t: "Updated" }))].map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-sm">
              <span className="min-w-0"><span className="mr-2 rounded bg-lilac-100 px-1.5 text-[10px] font-semibold">{p.t}</span><span className="font-mono text-xs">{p.sku}</span> {p.name}</span>
              <span className="flex shrink-0 gap-2 text-xs"><Link href={`/admin/products/${p.id}`} className="text-plum-700 underline">Edit</Link><Link href={`/product/${p.slug}`} target="_blank" className="text-plum-700 underline">View</Link></span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/products" className="btn-primary">Go to Manage Products</Link>
          <button onClick={reset} className="btn-outline bg-white"><RotateCcw className="size-4" /> Upload another file</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Step 1 */}
      <section className="rounded-2xl border border-lilac-100 bg-white p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-plum-900"><span className="grid size-6 place-items-center rounded-full bg-plum-800 text-xs text-white">1</span> Download the template</h2>
        <p className="mt-2 text-sm text-plum-900/70">Fill in one row for each colour and size. The template has two sample products, an Instructions sheet and a Lists sheet with your subcategories, colours and sizes.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <a href="/api/admin/bulk/template" className="btn-primary py-2.5"><Download className="size-4" /> Excel template (.xlsx)</a>
          <a href="/api/admin/bulk/template?format=csv" className="btn-outline py-2.5"><Download className="size-4" /> CSV template</a>
        </div>
      </section>

      {/* Step 2 */}
      <section className="rounded-2xl border border-lilac-100 bg-white p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-plum-900"><span className="grid size-6 place-items-center rounded-full bg-plum-800 text-xs text-white">2</span> Choose your file and photos</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <label className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed p-4 ${file ? "border-green-400 bg-green-50/50" : "border-plum-500/40 hover:bg-lilac-50"}`}>
            <FileSpreadsheet className="size-8 shrink-0 text-plum-700" />
            <span className="min-w-0 text-sm">
              <b className="block">{file ? file.name : "Choose Excel or CSV file"}</b>
              <span className="text-plum-900/60">{file ? `${(file.size / 1024).toFixed(0)} KB – checked automatically` : ".xlsx, .xls or .csv, up to 5 MB"}</span>
            </span>
            <input type="file" accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" hidden onChange={(e) => { const f = e.target.files?.[0] ?? null; setFile(f); if (f) check(f); e.target.value = ""; }} />
          </label>
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-lilac-300 p-4 hover:bg-lilac-50">
            <ImagePlus className="size-8 shrink-0 text-plum-700" />
            <span className="min-w-0 text-sm">
              <b className="block">{photos.length ? `${photos.length} photo${photos.length === 1 ? "" : "s"} selected` : "Choose product photos (optional)"}</b>
              <span className="text-plum-900/60">Name each photo with its Product Code, e.g. AC-KUR-101.jpg, AC-KUR-101-2.jpg</span>
            </span>
            <input type="file" accept="image/*" multiple hidden onChange={(e) => { setPhotos(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
          </label>
        </div>
        {busy === "check" && <p className="mt-3 flex items-center gap-2 text-sm text-plum-900/70"><Loader2 className="size-4 animate-spin" /> Checking your file…</p>}
        {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      </section>

      {/* Step 3 */}
      {report && (
        <section className="rounded-2xl border border-lilac-100 bg-white p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-plum-900"><span className="grid size-6 place-items-center rounded-full bg-plum-800 text-xs text-white">3</span> Check and import</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Box n={report.rowCount} label="rows read" />
            <Box n={ready.length} label="products ready" tone="good" />
            <Box n={broken.length} label="with mistakes" tone={broken.length ? "bad" : undefined} />
            <Box n={Object.values(matched.map).reduce((a, b) => a + b.length, 0)} label="photos matched" />
          </div>

          {report.issues.length > 0 && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 font-medium text-red-800"><XCircle className="size-4" /> {report.issues.length} mistake{report.issues.length === 1 ? "" : "s"} found – these products won&apos;t be imported until fixed</p>
                <button onClick={errorReport} className="btn-outline border-red-300 bg-white px-3 py-1.5 text-xs text-red-700 hover:bg-red-100 hover:text-red-800"><Download className="size-3.5" /> Download error report</button>
              </div>
              <ul className="mt-3 max-h-60 space-y-1 overflow-y-auto text-sm text-red-800">
                {report.issues.slice(0, 200).map((i, k) => <li key={k}><b>Row {i.row}</b>{i.sku ? ` (${i.sku})` : ""}: {i.message}</li>)}
              </ul>
            </div>
          )}
          {(warnings.length > 0 || matched.unmatched.length > 0) && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="flex items-center gap-2 font-medium"><AlertTriangle className="size-4" /> Please note</p>
              <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto">
                {matched.unmatched.length > 0 && <li>{matched.unmatched.length} photo{matched.unmatched.length === 1 ? "" : "s"} didn&apos;t match any Product Code: {matched.unmatched.slice(0, 8).map((f) => f.name).join(", ")}{matched.unmatched.length > 8 ? "…" : ""}</li>}
                {warnings.slice(0, 100).map((w, k) => <li key={k}>Row {w.row}{w.sku ? ` (${w.sku})` : ""}: {w.message}</li>)}
              </ul>
            </div>
          )}

          <div className="mt-5 overflow-x-auto rounded-xl border border-lilac-100">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-lilac-50 text-xs uppercase tracking-wider text-plum-900/70">
                <tr><th className="px-3 py-2">Result</th><th className="px-3 py-2">Product</th><th className="px-3 py-2">Category</th><th className="px-3 py-2">Variants</th><th className="px-3 py-2">Stock</th><th className="px-3 py-2">Price</th><th className="px-3 py-2">Photos</th></tr>
              </thead>
              <tbody className="divide-y divide-lilac-100">
                {report.products.map((p) => {
                  const pics = (matched.map[p.sku] ?? []).length;
                  return (
                    <tr key={p.sku} className={p.ready ? "" : "bg-red-50/40"}>
                      <td className="whitespace-nowrap px-3 py-2">{p.ready ? <span className="text-green-700">✓ {p.action === "create" ? "New" : "Update"}{p.status === "inactive" ? " (inactive)" : ""}</span> : <span className="text-red-700">✗ Fix first</span>}</td>
                      <td className="px-3 py-2"><span className="font-mono text-xs text-plum-900/60">{p.sku}</span><br />{p.name}</td>
                      <td className="px-3 py-2 text-xs">{p.category}</td>
                      <td className="px-3 py-2">{p.variants}</td>
                      <td className="px-3 py-2">{p.totalStock}</td>
                      <td className="px-3 py-2">{p.price != null ? `₹${p.price}` : "–"}</td>
                      <td className="px-3 py-2 text-xs">{pics ? `${pics} photo${pics === 1 ? "" : "s"}` : p.imageLinks ? `${p.imageLinks} link${p.imageLinks === 1 ? "" : "s"}` : p.action === "update" ? "keep current" : <span className="text-amber-700">none</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button onClick={runImport} disabled={!ready.length || !!busy} className="btn-primary py-3">
              {busy === "import" ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
              {busy === "import" ? progress || "Importing…" : `Import ${ready.length} product${ready.length === 1 ? "" : "s"}${broken.length ? ` (skip ${broken.length} with mistakes)` : ""}`}
            </button>
            <button onClick={() => check()} disabled={!!busy} className="btn-outline py-3"><RotateCcw className="size-4" /> Check again</button>
            <p className="text-xs text-plum-900/60">Fixed the mistakes? Choose the corrected file again – it&apos;s re-checked automatically.</p>
          </div>
        </section>
      )}
    </div>
  );
}

function Box({ n, label, tone }: { n: number; label: string; tone?: "good" | "bad" }) {
  return (
    <div className={`rounded-xl border p-3 ${tone === "good" ? "border-green-200 bg-green-50" : tone === "bad" ? "border-red-200 bg-red-50" : "border-lilac-100 bg-lilac-50/40"}`}>
      <p className="font-display text-2xl font-semibold">{n}</p>
      <p className="text-xs text-plum-900/60">{label}</p>
    </div>
  );
}
