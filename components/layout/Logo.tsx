import Image from "next/image";
import Link from "next/link";

/**
 * Store logo: the official APARNA COLLECTIONS artwork (photos/APARNA 3+9 1.pdf),
 * cut into transparent pieces in /public/brand: the peacock emblem, the
 * "अपर्णा कलेक्शन्स / Aparna Collections" wordmark and the "LADIES & KIDS WEAR" tagline.
 * `light` swaps in white lettering for dark backgrounds (footer, admin).
 * To change the logo later, overwrite the PNGs in /public/brand (keep the names and proportions).
 */
export default function Logo({ light = false, compact = false, small = false, className = "", href = "/" }: { light?: boolean; compact?: boolean; small?: boolean; className?: string; href?: string }) {
  // Intrinsic sizes: peacock 546×512, wordmark 1218×360, tagline 1312×80.
  const mark = compact ? "h-10" : small ? "h-16" : "h-11 sm:h-16";
  const word = compact ? "h-8" : small ? "h-12" : "h-9 sm:h-[50px]";
  return (
    <Link href={href} aria-label="APARNA COLLECTIONS – Ladies & Kids Wear – Home" className={`group inline-flex shrink-0 items-center gap-1.5 sm:gap-2 ${className}`}>
      <Image src="/brand/peacock.png" alt="" width={546} height={512} priority className={`w-auto shrink-0 transition-transform duration-500 group-hover:scale-105 ${mark}`} />
      <span className="flex flex-col items-center gap-1">
        {light ? (
          <Image src="/brand/wordmark-light.png" alt="" width={1218} height={360} priority className={`w-auto ${word}`} />
        ) : (
          <>
            <Image src="/brand/wordmark.png" alt="" width={1218} height={360} priority className={`w-auto dark:hidden ${word}`} />
            <Image src="/brand/wordmark-light.png" alt="" width={1218} height={360} className={`hidden w-auto dark:block ${word}`} />
          </>
        )}
        {!compact && (
          <>
            <Image src={light ? "/brand/tagline-light.png" : "/brand/tagline.png"} alt="" width={1312} height={80} className={`h-auto w-[140px] ${light ? "" : "dark:!hidden"} ${small ? "" : "hidden sm:block sm:w-[150px]"}`} />
            {!light && <Image src="/brand/tagline-light.png" alt="" width={1312} height={80} className={`h-auto w-[140px] !hidden ${small ? "dark:!block" : "sm:dark:!block sm:w-[150px]"}`} />}
          </>
        )}
      </span>
    </Link>
  );
}
