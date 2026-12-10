import type { Metadata } from "next";
import { db } from "@/lib/db";
import ProductForm from "@/components/admin/ProductForm";
import { PageHead } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Add New Product" };

export default async function NewProduct() {
  const [cats, settings, products] = await Promise.all([db.all("categories"), db.get("settings", "store"), db.all("products")]);
  return (
    <div>
      <PageHead title="Add New Product" sub="Add photos, fill in the details and press PUBLISH – the product appears on your website straight away." />
      <ProductForm categories={cats} sizeOptions={settings!.sizeOptions} colorOptions={settings!.colorOptions} allProducts={products.map((p) => ({ id: p.id, name: p.name }))} existingSkus={products.map((p) => p.sku)} />
    </div>
  );
}
