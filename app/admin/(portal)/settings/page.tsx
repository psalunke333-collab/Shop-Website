import Image from "next/image";
import { db } from "@/lib/db";
import { PageHead, Panel } from "@/components/admin/ui";
import SimpleForm from "@/components/admin/SimpleForm";
import { changePassword, saveSettings } from "@/app/admin/actions";
import { changeAdminEmail } from "@/app/admin/auth-actions";
import { requireAdmin } from "@/lib/auth";
import { razorpayConfigured } from "@/lib/razorpay";

export default async function Settings() {
  const [s, admin] = await Promise.all([db.get("settings", "store").then((x) => x!), requireAdmin()]);
  const hours = [...s.hours, { day: "", time: "" }, { day: "", time: "" }];
  return (
    <div className="space-y-6">
      <PageHead title="Store Settings" sub="Contact details, timings, shipping and Instagram gallery – shown across the website." />
      <SimpleForm action={saveSettings} submit="Save settings" className="space-y-6">
        <Panel title="Store & contact">
          <div className="grid gap-4 sm:grid-cols-2">
            <label><span className="label">Store name</span><input name="storeName" defaultValue={s.storeName} className="input" /></label>
            <label><span className="label">Tagline</span><input name="tagline" defaultValue={s.tagline} className="input" /></label>
            <label className="sm:col-span-2"><span className="label">Store address</span><input name="address" defaultValue={s.address} className="input" /></label>
            <label><span className="label">Phone (for click-to-call)</span><input name="phone" defaultValue={s.phone} className="input" placeholder="+91 XXXXX XXXXX" /></label>
            <label><span className="label">WhatsApp number (with country code)</span><input name="whatsapp" defaultValue={s.whatsapp} className="input" placeholder="91XXXXXXXXXX" /></label>
            <label><span className="label">Email</span><input name="email" type="email" defaultValue={s.email} className="input" placeholder="you@example.com" /></label>
            <label><span className="label">Instagram link</span><input name="instagram" defaultValue={s.instagram} className="input" /></label>
            <label><span className="label">Facebook link</span><input name="facebook" defaultValue={s.facebook} className="input" placeholder="https://facebook.com/…" /></label>
          </div>
        </Panel>
        <Panel title="Business hours">
          <div className="grid gap-3 sm:grid-cols-2">
            {hours.map((h, i) => (
              <div key={i} className="flex gap-2">
                <input name="hoursDay" defaultValue={h.day} placeholder="Days, e.g. Monday – Saturday" className="input" />
                <input name="hoursTime" defaultValue={h.time} placeholder="e.g. 10:30 AM – 9:00 PM" className="input" />
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-plum-900/50">Leave a row empty to remove it.</p>
        </Panel>
        <Panel title="Shipping & announcement">
          <div className="grid gap-4 sm:grid-cols-3">
            <label><span className="label">Free shipping above (₹)</span><input name="freeShippingThreshold" type="number" defaultValue={s.freeShippingThreshold} className="input" /></label>
            <label><span className="label">Shipping fee (₹)</span><input name="shippingFee" type="number" defaultValue={s.shippingFee} className="input" /></label>
            <label className="sm:col-span-3"><span className="label">Top announcement bar</span><input name="announcement" defaultValue={s.announcement} className="input" /></label>
          </div>
        </Panel>
        <Panel title="Google Analytics & Search Console">
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="label">Google Analytics Measurement ID</span>
              <input name="googleAnalyticsId" defaultValue={s.googleAnalyticsId ?? ""} className="input uppercase" placeholder="G-XXXXXXXXXX" />
              <span className="mt-1 block text-xs text-plum-900/50">Visitors, pages viewed, where they came from. Leave empty to turn off.</span>
            </label>
            <label>
              <span className="label">Search Console verification code</span>
              <input name="googleSiteVerification" defaultValue={s.googleSiteVerification ?? ""} className="input" placeholder="Paste the HTML tag or its code" />
              <span className="mt-1 block text-xs text-plum-900/50">For SEO: Google searches and positions. Sitemap: <b>/sitemap.xml</b></span>
            </label>
          </div>
          <p className="mt-3 text-xs text-plum-900/55">{s.googleAnalyticsId ? `✅ Analytics is on (${s.googleAnalyticsId}). Admin pages are never tracked.` : "ℹ️ Analytics is off."}</p>
        </Panel>
        <Panel title="Instagram gallery (homepage)">
          <p className="mb-3 text-xs text-plum-900/60">Upload your favourite Instagram photos. Untick a photo to remove it.</p>
          <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
            {s.instagramGallery.map((g) => (
              <label key={g} className="relative block aspect-square cursor-pointer overflow-hidden rounded-xl">
                <Image src={g} alt="" fill sizes="100px" className="object-cover" />
                <input type="checkbox" name="keepGallery" value={g} defaultChecked className="absolute right-1 top-1 size-4 accent-plum-700" />
              </label>
            ))}
          </div>
          <input type="file" name="gallery" multiple accept="image/*" className="input mt-3 py-2 text-xs" />
        </Panel>
      </SimpleForm>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Integrations (environment variables)">
          <ul className="space-y-2 text-sm">
            <li>{razorpayConfigured() ? "✅" : "⚠️"} Razorpay payments – {razorpayConfigured() ? "connected" : "COD only"}</li>
            <li>{process.env.CLOUDINARY_CLOUD_NAME || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.DATABASE_URL ? "✅" : "ℹ️"} Image storage – {process.env.CLOUDINARY_CLOUD_NAME ? "Cloudinary" : process.env.SUPABASE_SERVICE_ROLE_KEY ? "Supabase Storage" : process.env.DATABASE_URL ? "saved in the database" : "local folder (set DATABASE_URL before deploying)"}</li>
            <li>{process.env.DATABASE_URL ? "✅" : "ℹ️"} Database – {process.env.DATABASE_URL ? "PostgreSQL" : "local file (set DATABASE_URL before deploying)"}</li>
            <li>{process.env.RESEND_API_KEY ? "✅" : "⚠️"} Email (order updates and “Forgot password” links) – {process.env.RESEND_API_KEY ? "connected" : "not set up: reset links can't be emailed yet"}</li>
            <li>{process.env.WHATSAPP_CLOUD_TOKEN ? "✅" : "ℹ️"} WhatsApp Cloud API notifications</li>
          </ul>
          <p className="mt-3 text-xs text-plum-900/50">See README.md for how to get each key.</p>
        </Panel>
        <Panel title="Change admin password">
          <SimpleForm action={changePassword} submit="Update password" className="space-y-3">
            <input type="password" name="password" placeholder="New password (10+ chars)" className="input" autoComplete="new-password" aria-label="New password" />
            <input type="password" name="confirm" placeholder="Confirm password" className="input" autoComplete="new-password" aria-label="Confirm password" />
          </SimpleForm>
        </Panel>
        <Panel title="Admin login email">
          <p className="mb-3 text-sm text-plum-900/70">You log in with <b>{admin.email}</b>. “Forgot password” links are sent to this address, so use an email you can open.</p>
          <SimpleForm action={changeAdminEmail} submit="Change login email" className="space-y-3">
            <input type="email" name="email" required placeholder="New login email" className="input" autoComplete="email" aria-label="New login email" />
            <input type="password" name="password" required placeholder="Your current password" className="input" autoComplete="current-password" aria-label="Current password" />
          </SimpleForm>
        </Panel>
      </div>
    </div>
  );
}
