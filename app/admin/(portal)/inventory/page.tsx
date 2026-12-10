import type { Metadata } from "next";
import { db } from "@/lib/db";
import { totalStock } from "@/lib/format";
import { stockLevel } from "@/lib/variants";
import { PageHead } from "@/components/admin/ui";
import InventoryRow from "@/components/admin/InventoryRow";

export const metadata: Metadata = { title: "Inventory & Prices" };

export default async function Inventory({ searchParams }: { searchParams: Promise<{ low?: string }> }) {
  const low = (await searchParams).low === "1";
  const products = (await db.all("products")).filter((p) => !low || stockLevel(p) !== "ok").sort((a, b) => totalStock(a.stock) - totalStock(b.stock));
  return (
    <div>
      <PageHead
        title="Inventory & Prices"
        sub="Change stock for each colour and size (it saves when you leave the box) and update prices in one place."
        action={<a href={low ? "/admin/inventory" : "/admin/inventory?low=1"} className="btn-outline py-2">{low ? "Show all" : "Low & out of stock only"}</a>}
      />
      <ul className="space-y-3">{products.map((p) => <InventoryRow key={p.id} p={p} />)}</ul>
    </div>
  );
}
