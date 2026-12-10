"use client";

import Link from "next/link";
import { useTransition } from "react";
import { Eye, EyeOff, Loader2, Pencil, Trash2, ExternalLink } from "lucide-react";
import { deleteProduct, setProductStatus } from "@/app/admin/actions";

/** Edit · Preview · Activate/Deactivate · Delete buttons for one product in "Manage Products". */
export default function ProductRowActions({ id, slug, name, status }: { id: string; slug: string; name: string; status: "active" | "inactive" }) {
  const [pending, start] = useTransition();
  const active = status === "active";
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Link href={`/admin/products/${id}`} className="btn-outline px-3 py-1.5 text-xs"><Pencil className="size-3.5" /> Edit</Link>
      <Link href={`/product/${slug}`} target="_blank" className="btn-outline px-3 py-1.5 text-xs" title="Preview how customers see it"><ExternalLink className="size-3.5" /> Preview</Link>
      <button
        type="button"
        disabled={pending}
        onClick={() => start(() => setProductStatus(id, active ? "inactive" : "active"))}
        className={`btn px-3 py-1.5 text-xs ${active ? "border border-lilac-200 text-plum-800 hover:bg-lilac-50" : "bg-green-600 text-white hover:bg-green-700"}`}
      >
        {pending ? <Loader2 className="size-3.5 animate-spin" /> : active ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
        {active ? "Deactivate" : "Activate"}
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => { if (confirm(`Delete "${name}" permanently?\n\nTip: choose Deactivate instead if you only want to hide it for now.`)) start(() => deleteProduct(id)); }}
        className="btn px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
        aria-label={`Delete ${name}`}
      >
        <Trash2 className="size-3.5" /> Delete
      </button>
    </div>
  );
}
