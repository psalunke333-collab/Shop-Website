import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-x grid place-items-center py-28 text-center">
      <p className="eyebrow">404</p>
      <h1 className="section-title mt-2">This page has slipped off the rail</h1>
      <p className="mt-3 text-plum-900/60">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <div className="mt-8 flex gap-3"><Link href="/" className="btn-primary">Back to home</Link><Link href="/new-arrivals" className="btn-outline">New arrivals</Link></div>
    </div>
  );
}
