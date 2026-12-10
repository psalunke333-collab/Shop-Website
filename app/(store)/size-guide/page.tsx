import type { Metadata } from "next";
import { SizeGuideTable } from "@/components/product/SizeGuide";

export const metadata: Metadata = { title: "Size Guide", description: "Ladies' and kids' size charts with measurements." };

export default function SizeGuidePage() {
  return (
    <div className="container-x max-w-4xl py-14">
      <p className="eyebrow">Find your fit</p>
      <h1 className="section-title mt-2">Size Guide</h1>
      <p className="mt-3 text-plum-900/70">All measurements are body measurements in inches (kids&apos; height in cm). Between sizes? Choose the larger size, or ask us on WhatsApp.</p>
      <h2 className="mt-10 mb-4 font-display text-3xl font-semibold">Ladies</h2>
      <SizeGuideTable audience="ladies" />
      <h2 className="mt-10 mb-4 font-display text-3xl font-semibold">Kids</h2>
      <SizeGuideTable audience="kids" />
      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {[["Bust / chest", "Around the fullest part, keeping the tape level."], ["Waist", "Around your natural waistline, above the navel."], ["Hip", "Around the fullest part of your hips."]].map(([t, s]) => (
          <div key={t} className="card p-5"><p className="font-medium">{t}</p><p className="text-sm text-plum-900/60">{s}</p></div>
        ))}
      </div>
    </div>
  );
}
