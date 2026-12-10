import type { Coupon } from "./types";

export interface PricedLine {
  unitPrice: number;
  qty: number;
}

export interface Totals {
  subtotal: number;
  discount: number;
  pointsRedeemed: number;
  shipping: number;
  total: number;
  couponError?: string;
  freeShippingGap: number;
}

export interface CouponContext {
  isFirstOrder: boolean;
  isBirthdayMonth: boolean;
  isLoggedIn: boolean;
}

/** Validates a coupon against cart subtotal and customer context. Returns an error message or null. */
export function couponProblem(c: Coupon | null | undefined, subtotal: number, ctx: CouponContext): string | null {
  if (!c || !c.active) return "This coupon code is not valid.";
  if (c.expiresAt && new Date(c.expiresAt).getTime() < Date.now()) return "This coupon has expired.";
  if (c.usageLimit && c.usedCount >= c.usageLimit) return "This coupon has reached its usage limit.";
  if (subtotal < c.minOrder) return `Add items worth ₹${c.minOrder - subtotal} more to use this coupon.`;
  if (c.firstOrderOnly && !ctx.isFirstOrder) return "This coupon is valid on your first order only.";
  if (c.code === "BDAY15" && !(ctx.isLoggedIn && ctx.isBirthdayMonth))
    return "BDAY15 works during your birthday month – add your birthday in My Account.";
  return null;
}

/**
 * Single source of truth for cart maths – used by the cart UI and,
 * authoritatively, by the server when an order is placed.
 */
export function computeTotals(opts: {
  lines: PricedLine[];
  coupon?: Coupon | null;
  ctx: CouponContext;
  freeShippingThreshold: number;
  shippingFee: number;
  pointsToRedeem?: number;
  availablePoints?: number;
}): Totals {
  const subtotal = opts.lines.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  let discount = 0;
  let freeShip = false;
  let couponError: string | undefined;

  if (opts.coupon) {
    const problem = couponProblem(opts.coupon, subtotal, opts.ctx);
    if (problem) couponError = problem;
    else if (opts.coupon.type === "percent") {
      discount = Math.round((subtotal * opts.coupon.value) / 100);
      if (opts.coupon.maxDiscount) discount = Math.min(discount, opts.coupon.maxDiscount);
    } else if (opts.coupon.type === "flat") discount = Math.min(opts.coupon.value, subtotal);
    else if (opts.coupon.type === "freeship") freeShip = true;
  }

  // Loyalty: 1 point = ₹1, max 20% of subtotal after coupon
  const maxPoints = Math.floor((subtotal - discount) * 0.2);
  const pointsRedeemed = Math.max(0, Math.min(opts.pointsToRedeem ?? 0, opts.availablePoints ?? 0, maxPoints));

  const shipping = subtotal === 0 || freeShip || subtotal >= opts.freeShippingThreshold ? 0 : opts.shippingFee;
  const total = Math.max(0, subtotal - discount - pointsRedeemed + shipping);
  return {
    subtotal, discount, pointsRedeemed, shipping, total, couponError,
    freeShippingGap: Math.max(0, opts.freeShippingThreshold - subtotal),
  };
}

/** Points earned for an order: 1 point per ₹100 paid. */
export const pointsEarned = (total: number) => Math.floor(total / 100);
