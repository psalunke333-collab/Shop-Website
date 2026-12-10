import Link from "next/link";

export function PageHead({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-3xl font-semibold text-plum-950 sm:text-4xl">{title}</h1>
        {sub && <p className="mt-1 text-sm text-plum-900/60">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, action, children, className = "" }: { title?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-lilac-100 bg-white p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="font-sans text-sm font-semibold uppercase tracking-wider text-plum-900">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, sub, href }: { label: string; value: string; sub?: string; href?: string }) {
  const inner = (
    <>
      <p className="text-xs font-medium uppercase tracking-wider text-plum-900/60">{label}</p>
      <p className="mt-2 font-display text-3xl font-semibold text-plum-950">{value}</p>
      {sub && <p className="mt-1 text-xs text-plum-900/55">{sub}</p>}
    </>
  );
  return href ? (
    <Link href={href} className="rounded-2xl border border-lilac-100 bg-white p-5 transition hover:border-plum-500">{inner}</Link>
  ) : (
    <div className="rounded-2xl border border-lilac-100 bg-white p-5">{inner}</div>
  );
}

export function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-lilac-100 bg-white">
      <table className="w-full text-sm">
        <thead className="bg-lilac-50 text-left text-xs uppercase tracking-wider text-plum-800">
          <tr>{head.map((h, i) => <th key={i} className="whitespace-nowrap px-4 py-3 font-medium">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-lilac-100">{children}</tbody>
      </table>
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    delivered: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
    pending_payment: "bg-amber-100 text-amber-800",
    shipped: "bg-blue-100 text-blue-800",
    out_for_delivery: "bg-blue-100 text-blue-800",
  };
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${map[status] ?? "bg-lilac-100 text-plum-800"}`}>{status.replace(/_/g, " ")}</span>;
}

export function FormMsg({ state }: { state: { ok?: string; error?: string } | null }) {
  if (!state) return null;
  return state.error ? <p className="text-sm text-red-600" role="alert">{state.error}</p> : <p className="text-sm text-green-700">{state.ok}</p>;
}
