export type Audience = "ladies" | "kids";
export type TryOnCategory = "auto" | "tops" | "bottoms" | "one-pieces";

export interface Category {
  id: string;
  slug: string;
  name: string;
  audience: Audience;
  image?: string;
  sort: number;
}

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  slug: string;
  /** Product code, unique, e.g. AC-KUR-001. Used to match photos in bulk upload. */
  sku: string;
  /** Inactive products are hidden from the website but kept in the admin portal. */
  status: "active" | "inactive";
  name: string;
  audience: Audience; // category: Ladies Wear / Kids Wear
  categorySlug: string; // subcategory: kurtis, sarees, …
  description: string;
  details: string[]; // fabric, fit, care…
  price: number; // original price (MRP) in ₹
  sellingPrice: number; // regular selling price in ₹ (≤ MRP)
  discountPrice?: number | null; // optional offer price in ₹ (< selling price)
  /**
   * Price, sizes and stock not entered yet: the product is shown with "Price on request"
   * and customers enquire on WhatsApp instead of adding it to the bag.
   * Cleared automatically when the owner saves a price in the admin portal.
   */
  priceOnRequest?: boolean;
  /** What the customer pays when lower than the MRP (derived: discount price, else selling price). */
  salePrice?: number | null;
  images: string[];
  /** Index into images of a clean garment photo used by the AI try-on. */
  tryOnImageIndex: number;
  tryOnCategory: TryOnCategory;
  tryOnEnabled: boolean;
  sizes: string[];
  colors: ProductColor[];
  /** pieces per colour + size, keyed "Colour|Size" (see lib/variants.ts) */
  variantStock?: Record<string, number>;
  /** pieces per size across colours (derived from variantStock); total stock = sum */
  stock: Record<string, number>;
  tags: string[]; // e.g. navratri, diwali, wedding, summer, monsoon, clearance, festive
  isNew: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  popularity: number; // sales/views score used for sorting
  rating: number;
  reviewCount: number;
  frequentlyBoughtWith: string[]; // product ids
  createdAt: string;
  updatedAt: string;
}

export interface Address {
  id: string;
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  passwordHash: string;
  /** bumped when the password changes, which signs out every other session */
  sessionVersion?: number;
  role: "customer" | "admin";
  addresses: Address[];
  wishlist: string[];
  loyaltyPoints: number;
  referralCode: string;
  referredBy?: string | null;
  birthday?: string | null; // YYYY-MM-DD
  anniversary?: string | null;
  consent: { email: boolean; whatsapp: boolean };
  createdAt: string;
}

export interface CartLine {
  productId: string;
  size: string;
  color: string;
  qty: number;
}

export type OrderStatus =
  | "pending_payment"
  | "placed"
  | "confirmed"
  | "packed"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export interface OrderLine extends CartLine {
  name: string;
  image: string;
  unitPrice: number;
  mrp: number;
}

export interface Order {
  id: string;
  number: string; // human friendly e.g. AC-24001
  accessKey?: string; // secret for guest order links
  userId?: string | null;
  email: string;
  phone: string;
  address: Address;
  lines: OrderLine[];
  subtotal: number;
  discount: number;
  pointsRedeemed: number;
  shipping: number;
  total: number;
  couponCode?: string | null;
  paymentMethod: "cod" | "online";
  paymentStatus: "pending" | "paid" | "failed" | "refunded";
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  status: OrderStatus;
  timeline: { status: OrderStatus; at: string; note?: string }[];
  trackingUrl?: string | null;
  notes?: string;
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  type: "percent" | "flat" | "freeship";
  value: number;
  minOrder: number;
  maxDiscount?: number | null;
  firstOrderOnly: boolean;
  usageLimit?: number | null;
  usedCount: number;
  expiresAt?: string | null;
  active: boolean;
}

export interface Review {
  id: string;
  productId: string;
  userId?: string | null;
  name: string;
  rating: number;
  title: string;
  body: string;
  photo?: string | null;
  approved: boolean;
  verified: boolean;
  createdAt: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  ctaLabel: string;
  ctaHref: string;
  placement: "hero" | "seasonal" | "offer";
  endsAt?: string | null; // countdown
  badge?: string | null;
  active: boolean;
  sort: number;
}

export interface StoreSettings {
  id: "store";
  storeName: string;
  tagline: string;
  address: string;
  phone: string; // empty = placeholder shown
  whatsapp: string; // digits with country code, e.g. 9198xxxxxxx
  email: string;
  instagram: string;
  facebook: string;
  hours: { day: string; time: string }[];
  freeShippingThreshold: number;
  shippingFee: number;
  announcement: string;
  sizeOptions: string[];
  colorOptions: ProductColor[];
  instagramGallery: string[];
  /** Google Analytics 4 Measurement ID (G-…); empty = analytics off. */
  googleAnalyticsId?: string;
  /** Google Search Console "HTML tag" verification code. */
  googleSiteVerification?: string;
}

export interface Subscriber {
  id: string;
  email: string;
  source: string;
  createdAt: string;
}

export interface NotifyRequest {
  id: string;
  productId: string;
  size?: string;
  email?: string;
  phone?: string;
  notified: boolean;
  createdAt: string;
}

export interface SavedCart {
  id: string; // userId
  userId: string;
  lines: CartLine[];
  updatedAt: string;
  remindedAt?: string | null;
}

export interface ContactMessage {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  message: string;
  createdAt: string;
  handled: boolean;
}

export interface OutboxMessage {
  id: string;
  channel: "email" | "whatsapp";
  to: string;
  subject?: string;
  body: string;
  status: "sent" | "queued" | "failed" | "skipped";
  reason?: string;
  createdAt: string;
}

export interface PasswordReset {
  id: string;
  userId: string;
  /** sha256 of the emailed token – the token itself is never stored */
  tokenHash: string;
  expiresAt: string;
  usedAt?: string | null;
  createdAt: string;
}

/* ───────────── AI shopping assistant ───────────── */

export interface ChatbotFaq {
  id: string;
  q: string;
  a: string;
}

export type ChatbotPriority = "best_match" | "new" | "bestseller" | "offers" | "price_low";

export interface ChatbotConfig {
  id: "config";
  enabled: boolean;
  welcome: string;
  quickReplies: string[];
  faqs: ChatbotFaq[];
  /** short offer lines the assistant may mention, e.g. "Navratri sale – 20% off kurta sets" */
  promos: string[];
  /** extra facts for the assistant (alterations, gift wrap, policies…) */
  storeNotes: string;
  rules: {
    maxResults: number; // products per reply, 1–6
    hideOutOfStock: boolean;
    priority: ChatbotPriority;
  };
  privacy: {
    saveConversations: boolean;
    retentionDays: number;
  };
  updatedAt: string;
}

export interface ChatTurn {
  role: "user" | "assistant";
  text: string;
  at: string;
  productIds?: string[];
}

/** One assistant conversation. Phone numbers and emails are removed before saving. */
export interface ChatSession {
  id: string;
  startedAt: string;
  updatedAt: string;
  turns: ChatTurn[];
  handoff: boolean;
  page?: string;
}

/** One product search made by the assistant – powers "popular requests" and "not found". */
export interface ChatSearch {
  id: string;
  sessionId: string;
  at: string;
  query: string;
  summary: string;
  resultCount: number;
  relaxed: string[];
}

export interface Collections {
  users: User;
  products: Product;
  categories: Category;
  orders: Order;
  coupons: Coupon;
  reviews: Review;
  banners: Banner;
  settings: StoreSettings;
  subscribers: Subscriber;
  notifyRequests: NotifyRequest;
  carts: SavedCart;
  messages: ContactMessage;
  outbox: OutboxMessage;
  passwordResets: PasswordReset;
  chatbot: ChatbotConfig;
  chatSessions: ChatSession;
  chatSearches: ChatSearch;
}
export type CollectionName = keyof Collections;
