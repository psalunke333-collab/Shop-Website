import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { PageHead } from "@/components/admin/ui";
import { ActionButton, DeleteButton } from "@/components/admin/Buttons";
import { deleteReview, moderateReview } from "@/app/admin/actions";

export default async function ReviewsAdmin({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  const all = (await searchParams).all === "1";
  const [reviews, products] = await Promise.all([db.all("reviews"), db.all("products")]);
  const list = reviews.filter((r) => all || !r.approved).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <div>
      <PageHead title="Customer Reviews" sub={all ? `${reviews.length} reviews` : `${list.length} awaiting approval`} action={<Link href={all ? "/admin/reviews" : "/admin/reviews?all=1"} className="btn-outline py-2">{all ? "Pending only" : "Show all"}</Link>} />
      {!list.length && <p className="rounded-2xl bg-white p-8 text-center text-plum-900/60">Nothing to review 🎉</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        {list.map((r) => {
          const p = products.find((x) => x.id === r.productId);
          return (
            <article key={r.id} className="rounded-2xl border border-lilac-100 bg-white p-5">
              <p className="text-xs text-plum-900/50">{p ? <Link href={`/product/${p.slug}`} target="_blank" className="underline">{p.name}</Link> : "Deleted product"} · {formatDate(r.createdAt)}</p>
              <p className="mt-2 text-gold">{"★".repeat(r.rating)}<span className="text-lilac-200">{"★".repeat(5 - r.rating)}</span> <span className="font-semibold text-plum-900">{r.title}</span></p>
              <p className="mt-1 text-sm">{r.body}</p>
              {r.photo && <div className="relative mt-3 size-28 overflow-hidden rounded-xl"><Image src={r.photo} alt="" fill sizes="112px" className="object-cover" /></div>}
              <p className="mt-2 text-xs text-plum-900/60">{r.name}{r.verified ? " · verified buyer" : ""} · {r.approved ? "Published" : "Pending"}</p>
              <div className="mt-3 flex gap-4">
                {r.approved ? <ActionButton action={moderateReview.bind(null, r.id, false)}>Unpublish</ActionButton> : <ActionButton action={moderateReview.bind(null, r.id, true)} className="btn-primary px-4 py-1.5 text-xs">Approve & publish</ActionButton>}
                <DeleteButton action={deleteReview.bind(null, r.id)} label="Delete this review?" />
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
