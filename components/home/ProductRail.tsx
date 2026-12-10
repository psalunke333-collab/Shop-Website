import type { Product } from "@/lib/types";
import ProductCard from "@/components/product/ProductCard";

/** Horizontally scrollable on mobile, grid on desktop. */
export default function ProductRail({ products }: { products: Product[] }) {
  return (
    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0 lg:grid-cols-4">
      {products.map((p) => (
        <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-auto">
          <ProductCard p={p} />
        </div>
      ))}
    </div>
  );
}
