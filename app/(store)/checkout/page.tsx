import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { getSettings } from "@/lib/data";
import { razorpayConfigured } from "@/lib/razorpay";
import CheckoutClient from "./CheckoutClient";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const [user, s] = await Promise.all([currentUser(), getSettings()]);
  return (
    <CheckoutClient
      user={user ? { name: user.name, email: user.email, phone: user.phone ?? "", addresses: user.addresses, loyaltyPoints: user.loyaltyPoints } : null}
      freeShippingThreshold={s.freeShippingThreshold}
      shippingFee={s.shippingFee}
      onlineEnabled={razorpayConfigured()}
    />
  );
}
