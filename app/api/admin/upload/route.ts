import { NextResponse } from "next/server";
import { adminOrNull, rateLimit } from "@/lib/auth";
import { bad } from "@/lib/http";
import { uploadImage } from "@/lib/upload";

/**
 * Admin photo upload: one image per request (the admin portal shrinks phone photos in the
 * browser first). Stored in Cloudinary or Supabase Storage when configured, otherwise in public/uploads.
 * Returns { url } to keep in the product form until the product is published.
 */
export async function POST(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return bad("Please log in to the admin portal again.", 401);
  if (!rateLimit(`admin-upload:${admin.id}`, 300, 3600_000)) return bad("Too many uploads – please wait a few minutes.", 429);
  let fd: FormData;
  try {
    fd = await req.formData();
  } catch {
    return bad("Upload failed – please try again.");
  }
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return bad("Choose a photo to upload.");
  try {
    return NextResponse.json({ url: await uploadImage(file, "products") });
  } catch (e) {
    return bad(e instanceof Error ? e.message : "Upload failed");
  }
}
