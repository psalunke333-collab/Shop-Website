/**
 * Feature switches.
 *
 * AI Virtual Try-On is switched OFF: the try-on provider (FASHN) has no free plan.
 * The code is kept so it can come back later. To turn it on again, add these to
 * .env.local and rebuild (npm run build):
 *   NEXT_PUBLIC_TRYON_ENABLED=true
 *   FASHN_API_KEY=your-key
 */
export const TRYON_ENABLED = process.env.NEXT_PUBLIC_TRYON_ENABLED === "true";
