import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { db } from "@/lib/db";
import ProductForm from "@/components/admin/ProductForm";
import { PageHead } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Edit Product" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [p, cats, settings, products] = await Promise.all([db.get("products", id), db.all("categories"), db.get("settings", "store"), db.all("products")]);
  if (!p) notFound();
  return (
    <div>
      <PageHead
        title="Edit Product"
        sub={`${p.name} · ${p.sku} · ${p.status === "inactive" ? "Inactive (hidden from customers)" : "Active on the website"}`}
        action={<Link href={`/product/${p.slug}`} target="_blank" className="btn-outline py-2"><Eye className="size-4" /> Preview on website</Link>}
      />
      <ProductForm p={p} categories={cats} sizeOptions={settings!.sizeOptions} colorOptions={settings!.colorOptions} allProducts={products.map((x) => ({ id: x.id, name: x.name }))} existingSkus={products.map((x) => x.sku)} />
    </div>
  );
}
