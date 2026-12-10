import Link from "next/link";

export default function SectionHeader({ eyebrow, title, href, linkLabel = "View all", center = false }: { eyebrow?: string; title: string; href?: string; linkLabel?: string; center?: boolean }) {
  return (
    <div className={`mb-8 flex flex-col gap-3 sm:mb-10 ${center ? "items-center text-center" : "sm:flex-row sm:items-end sm:justify-between"}`}>
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className="section-title mt-2">{title}</h2>
      </div>
      {href && (
        <Link href={href} className="group text-sm font-medium text-plum-700 underline-offset-8 hover:underline">
          {linkLabel} <span className="inline-block transition group-hover:translate-x-1">→</span>
        </Link>
      )}
    </div>
  );
}
