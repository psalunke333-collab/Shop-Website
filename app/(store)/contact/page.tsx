import type { Metadata } from "next";
import { MapPin, Phone, Mail, Clock, Navigation } from "lucide-react";
import { getSettings } from "@/lib/data";
import { INSTAGRAM_HANDLE, mapsDirectionsUrl, mapsEmbedUrl } from "@/lib/site";
import { waLink } from "@/lib/format";
import { Facebook, Instagram } from "@/components/icons";
import { WhatsAppIcon } from "@/components/layout/WhatsAppFloat";
import ContactForm from "@/components/account/ContactForm";

export const metadata: Metadata = {
  title: "Contact & Store Location",
  description: "Visit APARNA COLLECTIONS at Bhaskara H Wing, Shop No. 15, DSK Vishwa, Dhayari, Pune. Get directions, call or WhatsApp us.",
};

export default async function ContactPage() {
  const s = await getSettings();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    name: "APARNA COLLECTIONS",
    address: { "@type": "PostalAddress", streetAddress: "Bhaskara H Wing, Shop No. 15, DSK Vishwa, Dhayari", addressLocality: "Pune", addressRegion: "Maharashtra", addressCountry: "IN" },
    ...(s.phone ? { telephone: s.phone } : {}),
    sameAs: [s.instagram, s.facebook].filter(Boolean),
  };
  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <section className="bg-lilac-50 py-14 text-center">
        <p className="eyebrow">We&apos;d love to see you</p>
        <h1 className="section-title mt-2">Visit the Boutique</h1>
        <p className="mx-auto mt-3 max-w-xl text-plum-900/70">Drop by our Dhayari store, call us, or simply message us on WhatsApp.</p>
      </section>
      <div className="container-x mt-12 grid gap-10 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="card space-y-5 p-7">
            <h2 className="font-display text-3xl font-semibold">{s.storeName}</h2>
            <p className="flex gap-3"><MapPin className="mt-1 size-5 shrink-0 text-plum-600" /> <span>{s.address}</span></p>
            <p className="flex gap-3"><Phone className="mt-1 size-5 shrink-0 text-plum-600" /> {s.phone ? <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="hover:underline">{s.phone}</a> : <span className="italic text-plum-900/50">Phone number – add in Admin → Settings</span>}</p>
            <p className="flex gap-3"><Mail className="mt-1 size-5 shrink-0 text-plum-600" /> {s.email ? <a href={`mailto:${s.email}`} className="hover:underline">{s.email}</a> : <span className="italic text-plum-900/50">Email – add in Admin → Settings</span>}</p>
            <div className="flex gap-3"><Clock className="mt-1 size-5 shrink-0 text-plum-600" /><div>{s.hours.map((h) => <p key={h.day}><span className="font-medium">{h.day}:</span> {h.time || <span className="italic text-plum-900/50">timings to be updated</span>}</p>)}</div></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <a href={mapsDirectionsUrl(s.address)} target="_blank" rel="noopener noreferrer" className="btn-primary"><Navigation className="size-4" /> Get directions</a>
              {s.phone ? <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="btn-outline"><Phone className="size-4" /> Call now</a> : <span className="btn-outline pointer-events-none opacity-50"><Phone className="size-4" /> Call now</span>}
              <a href={waLink(s.whatsapp, "Hi Aparna Collections! I have a query.")} target="_blank" rel="noopener noreferrer" className="btn-wa"><WhatsAppIcon className="size-4" /> WhatsApp us</a>
              <a href={s.instagram} target="_blank" rel="noopener noreferrer" className="btn-outline"><Instagram className="size-4" /> {INSTAGRAM_HANDLE}</a>
              {s.facebook && <a href={s.facebook} target="_blank" rel="noopener noreferrer" className="btn-outline sm:col-span-2"><Facebook className="size-4" /> Facebook</a>}
            </div>
          </div>
          <div className="card p-7">
            <h2 className="font-display text-2xl font-semibold">Send us a message</h2>
            <p className="mb-5 text-sm text-plum-900/60">We usually reply within a few hours during store timings.</p>
            <ContactForm />
          </div>
        </div>
        <div className="overflow-hidden rounded-3xl border border-lilac-100 bg-white lg:sticky lg:top-28 lg:h-[640px]">
          <iframe title="APARNA COLLECTIONS on Google Maps" src={mapsEmbedUrl(s.address)} className="h-[420px] w-full lg:h-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        </div>
      </div>
    </div>
  );
}
