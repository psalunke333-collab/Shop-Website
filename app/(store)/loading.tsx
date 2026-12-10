/** Shown instantly while a shop page (category, search, offers…) loads. */
export default function LoadingStore() {
  return (
    <div className="container-x py-6 md:py-10" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <div className="mb-5 h-8 w-56 animate-pulse rounded bg-plum-900/10" />
      <div className="mb-6 flex gap-2 overflow-hidden">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-8 w-24 shrink-0 animate-pulse rounded-full bg-plum-900/10" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <div key={i}>
            <div className="aspect-[4/5] w-full animate-pulse rounded-2xl bg-plum-900/10" />
            <div className="mt-3 h-3 w-4/5 animate-pulse rounded bg-plum-900/10" />
            <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-plum-900/10" />
          </div>
        ))}
      </div>
    </div>
  );
}
