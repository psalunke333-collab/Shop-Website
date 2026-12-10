/** Shown instantly while a product page loads, so a tap never feels frozen. */
export default function LoadingProduct() {
  return (
    <div className="container-x py-6 md:py-10" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading product…</span>
      <div className="mb-4 h-3 w-48 animate-pulse rounded bg-plum-900/10" />
      <div className="grid gap-8 md:grid-cols-2">
        <div>
          <div className="aspect-[4/5] w-full animate-pulse rounded-3xl bg-plum-900/10" />
          <div className="mt-3 flex gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="size-16 animate-pulse rounded-xl bg-plum-900/10" />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <div className="h-3 w-20 animate-pulse rounded bg-plum-900/10" />
          <div className="h-8 w-4/5 animate-pulse rounded bg-plum-900/10" />
          <div className="h-8 w-3/5 animate-pulse rounded bg-plum-900/10" />
          <div className="h-7 w-40 animate-pulse rounded bg-plum-900/10" />
          <div className="flex gap-3 pt-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="size-10 animate-pulse rounded-full bg-plum-900/10" />
            ))}
          </div>
          <div className="h-12 w-full animate-pulse rounded-full bg-plum-900/10" />
          <div className="h-12 w-full animate-pulse rounded-full bg-plum-900/5" />
        </div>
      </div>
    </div>
  );
}
