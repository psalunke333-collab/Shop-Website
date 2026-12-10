export const inr = (n: number) =>
  "₹" + Math.round(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });

export const PLACEHOLDER_IMG = "/placeholder-product.svg";
export const productImage = (images: string[], i = 0) => images[i] || images[0] || PLACEHOLDER_IMG;

export function discountPct(price: number, sale?: number | null) {
  if (!sale || sale >= price) return 0;
  return Math.round(((price - sale) / price) * 100);
}

export const totalStock = (stock: Record<string, number>) =>
  Object.values(stock).reduce((a, b) => a + (b || 0), 0);

export function waLink(number: string, text: string) {
  const digits = (number || "").replace(/\D/g, "");
  // with no number configured wa.me opens the WhatsApp share sheet (choose a chat)
  return digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export const ORDER_STATUS_LABEL: Record<string, string> = {
  pending_payment: "Awaiting payment",
  placed: "Order placed",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
