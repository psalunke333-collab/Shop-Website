import { NextResponse } from "next/server";
import { getSettings } from "@/lib/data";

export async function GET() {
  const s = await getSettings();
  return NextResponse.json({ whatsapp: s.whatsapp, phone: s.phone, freeShippingThreshold: s.freeShippingThreshold, shippingFee: s.shippingFee, razorpay: !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) });
}
