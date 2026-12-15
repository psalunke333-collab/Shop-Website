import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { Heart, Sparkles, Users, MapPin } from "lucide-react";
import { img, SLOGAN } from "@/lib/site";

export const metadata: Metadata = { title: "About Us", description: "APARNA COLLECTIONS – a ladies' and kids' wear boutique in Dhayari, Pune." };

export default function AboutPage() {
  return (
    <div>
      <section className="keep-light relative h-[50vh] min-h-[360px] overflow-hidden">
        <Image src={img("1622218286192-95f6a20083c7", 1800)} alt="Boutique clothing rail" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-plum-950/60" />
        <div className="container-x relative flex h-full flex-col justify-center text-white">
          <p className="eyebrow text-lilac-200">Our story</p>
          <h1 className="mt-2 max-w-2xl font-display text-5xl font-semibold sm:text-6xl">A boutique built around you.</h1>
        </div>
      </section>
      <section className="container-x mt-16 grid items-center gap-12 lg:grid-cols-2">
        <div className="space-y-5 text-plum-900/80">
          <p className="eyebrow">APARNA COLLECTIONS</p>
          <h2 className="section-title">Ladies & kids wear, chosen with care</h2>
          <p>APARNA COLLECTIONS is a ladies&apos; and kids&apos; wear boutique in DSK Vishwa, Dhayari, Pune. We bring together everyday kurtis, elegant sarees, festive kurta sets, gowns, co-ords and thoughtfully designed feeding kurtis – alongside party wear, ethnic outfits and comfortable everyday clothing for children.</p>
          <p>Every piece is handpicked for fabric, fit and finish, so you can shop with confidence whether you visit the boutique or order online.</p>
          <p className="font-display text-2xl italic text-plum-800">“{SLOGAN}”</p>
          <div className="flex gap-3"><Link href="/ladies-wear" className="btn-primary">Shop the collection</Link><Link href="/contact" className="btn-outline">Visit us</Link></div>
        </div>
        <div className="relative aspect-[4/5] overflow-hidden rounded-3xl">
          <Image src={img("1583391733956-3750e0ff4e8b", 1000)} alt="" fill sizes="50vw" className="object-cover" />
        </div>
      </section>
      <section className="container-x mt-20 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          [Heart, "Handpicked quality", "Fabrics and finishes we'd wear ourselves."],
          [Users, "For the whole family", "Ladies' wear and kids' wear under one roof."],
          [Sparkles, "New styles regularly", "Fresh kurtis, sarees and kids' wear added often."],
          [MapPin, "Local & personal", "Visit us in Dhayari or chat on WhatsApp."],
        ].map(([I, t, s]) => {
          const Icon = I as typeof Heart;
          return (
            <div key={t as string} className="card p-6">
              <Icon className="size-6 text-plum-600" />
              <p className="mt-3 font-medium">{t as string}</p>
              <p className="text-sm text-plum-900/60">{s as string}</p>
            </div>
          );
        })}
      </section>
    </div>
  );
}
