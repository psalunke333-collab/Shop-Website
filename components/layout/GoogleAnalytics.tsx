import Script from "next/script";

/** Shape of a GA4 Measurement ID, e.g. G-AB12CD34EF. */
export const GA_ID_RE = /^G-[A-Z0-9]{4,20}$/;

/**
 * Google Analytics 4 for the shop pages (not the admin portal).
 * Turned on by pasting the Measurement ID in Admin → Store Settings.
 * GA4's "enhanced measurement" counts page changes inside the site automatically.
 */
export default function GoogleAnalytics({ id }: { id?: string }) {
  if (!id || !GA_ID_RE.test(id)) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" />
      <Script id="ga4" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${id}');`}
      </Script>
    </>
  );
}
