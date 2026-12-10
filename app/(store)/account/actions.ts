"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, newId } from "@/lib/db";
import { requireUser } from "@/lib/auth";

const Profile = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^((\+91)?[6-9]\d{9})?$/, "Invalid mobile number"),
  birthday: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/),
  anniversary: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/),
});

export async function updateProfile(_: unknown, fd: FormData) {
  const u = await requireUser();
  const p = Profile.safeParse(Object.fromEntries(["name", "phone", "birthday", "anniversary"].map((k) => [k, String(fd.get(k) ?? "")])));
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Invalid details" };
  await db.update("users", u.id, {
    name: p.data.name,
    phone: p.data.phone || undefined,
    birthday: p.data.birthday || null,
    anniversary: p.data.anniversary || null,
    consent: { email: fd.get("consentEmail") === "on", whatsapp: fd.get("consentWhatsapp") === "on" },
  });
  revalidatePath("/account");
  return { ok: "Profile saved" };
}

const Addr = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^(\+91)?[6-9]\d{9}$/, "Invalid phone"),
  line1: z.string().trim().min(4).max(160),
  line2: z.string().trim().max(160),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Invalid PIN code"),
});

export async function addAddress(_: unknown, fd: FormData) {
  const u = await requireUser();
  const p = Addr.safeParse(Object.fromEntries(["name", "phone", "line1", "line2", "city", "state", "pincode"].map((k) => [k, String(fd.get(k) ?? "")])));
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Invalid address" };
  await db.update("users", u.id, { addresses: [...u.addresses, { id: newId("a"), ...p.data, isDefault: u.addresses.length === 0 }] });
  revalidatePath("/account");
  return { ok: "Address added" };
}

export async function removeAddress(id: string) {
  const u = await requireUser();
  await db.update("users", u.id, { addresses: u.addresses.filter((a) => a.id !== id) });
  revalidatePath("/account");
}

export async function setDefaultAddress(id: string) {
  const u = await requireUser();
  await db.update("users", u.id, { addresses: u.addresses.map((a) => ({ ...a, isDefault: a.id === id })) });
  revalidatePath("/account");
}
