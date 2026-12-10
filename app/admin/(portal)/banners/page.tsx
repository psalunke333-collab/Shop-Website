import Image from "next/image";
import { db } from "@/lib/db";
import type { Banner } from "@/lib/types";
import { PageHead, Panel } from "@/components/admin/ui";
import SimpleForm from "@/components/admin/SimpleForm";
import { DeleteButton } from "@/components/admin/Buttons";
import { deleteBanner, saveBanner } from "@/app/admin/actions";

function Fields({ b }: { b?: Banner }) {
  const local = b?.endsAt ? new Date(new Date(b.endsAt).getTime() + 5.5 * 3600000).toISOString().slice(0, 16) : "";
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {b && <input type="hidden" name="id" value={b.id} />}
      <label><span className="label">Title</span><input name="title" required defaultValue={b?.title} className="input" /></label>
      <label><span className="label">Subtitle</span><input name="subtitle" defaultValue={b?.subtitle} className="input" /></label>
      <label><span className="label">Placement</span><select name="placement" defaultValue={b?.placement ?? "hero"} className="input"><option value="hero">Homepage hero slider</option><option value="offer">Offer banner (with countdown)</option><option value="seasonal">Seasonal banner</option></select></label>
      <label><span className="label">Badge (optional)</span><input name="badge" defaultValue={b?.badge ?? ""} className="input" placeholder="e.g. Limited Time" /></label>
      <label><span className="label">Button text</span><input name="ctaLabel" defaultValue={b?.ctaLabel ?? "Shop now"} className="input" /></label>
      <label><span className="label">Button link</span><input name="ctaHref" defaultValue={b?.ctaHref ?? "/offers"} className="input" placeholder="/collections/diwali" /></label>
      <label><span className="label">Countdown ends (optional, IST)</span><input type="datetime-local" name="endsAt" defaultValue={local} className="input" /></label>
      <label><span className="label">Order</span><input type="number" name="sort" defaultValue={b?.sort ?? 0} className="input" /></label>
      <label><span className="label">Upload image</span><input type="file" name="image" accept="image/*" className="input py-2 text-xs" /></label>
      <label><span className="label">…or image URL</span><input name="imageUrl" className="input" placeholder="https://" /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={b?.active ?? true} className="accent-plum-700" /> Active</label>
    </div>
  );
}

export default async function Banners() {
  const banners = (await db.all("banners")).sort((a, b) => a.placement.localeCompare(b.placement) || a.sort - b.sort);
  return (
    <div className="space-y-6">
      <PageHead title="Promotional Banners" sub="Hero slides, offer banners with countdown timers and seasonal banners." />
      <Panel title="Create banner"><SimpleForm action={saveBanner} submit="Create banner"><Fields /></SimpleForm></Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        {banners.map((b) => (
          <details key={b.id} className="overflow-hidden rounded-2xl border border-lilac-100 bg-white">
            <summary className="flex cursor-pointer list-none gap-4 p-4">
              <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-lg bg-lilac-50"><Image src={b.image} alt="" fill sizes="128px" className="object-cover" /></div>
              <div className="flex-1 text-sm">
                <p className="font-medium">{b.title}</p>
                <p className="text-plum-900/60">{b.placement} · {b.active ? "Active" : "Hidden"}{b.endsAt ? ` · ends ${new Date(b.endsAt).toLocaleString("en-IN")}` : ""}</p>
              </div>
            </summary>
            <div className="border-t border-lilac-100 p-4">
              <SimpleForm action={saveBanner}><Fields b={b} /></SimpleForm>
              <div className="mt-3"><DeleteButton action={deleteBanner.bind(null, b.id)} label="Delete this banner?" /></div>
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
