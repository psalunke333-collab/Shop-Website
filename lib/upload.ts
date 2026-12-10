import "server-only";
import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { filesInDatabase, saveFile } from "@/lib/db";

const ALLOWED: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const MAX_UPLOAD = 6 * 1024 * 1024;

/** Detect real image type from magic bytes (don't trust the browser's content-type). */
function sniff(buf: Buffer): string | null {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "image/webp";
  return null;
}

/**
 * Stores a public image (product photos, banners, review photos).
 * Cloudinary when configured, otherwise public/uploads (local/demo only –
 * serverless hosts like Vercel have a read-only filesystem, so configure Cloudinary there).
 */
export async function uploadImage(file: File, folder: string): Promise<string> {
  if (file.size > MAX_UPLOAD) throw new Error("Image is too large (max 6 MB).");
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniff(buf);
  if (!mime || !ALLOWED[mime]) throw new Error("Only JPG, PNG or WEBP images are allowed.");

  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
  if (cloud && key && secret) {
    const timestamp = Math.floor(Date.now() / 1000);
    const fld = `aparna/${folder}`;
    const signature = crypto.createHash("sha1").update(`folder=${fld}&timestamp=${timestamp}${secret}`).digest("hex");
    const fd = new FormData();
    fd.set("file", `data:${mime};base64,${buf.toString("base64")}`);
    fd.set("api_key", key);
    fd.set("timestamp", String(timestamp));
    fd.set("folder", fld);
    fd.set("signature", signature);
    const r = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body: fd });
    const d = (await r.json()) as { secure_url?: string; error?: { message: string } };
    if (!r.ok || !d.secure_url) throw new Error(d.error?.message ?? "Upload failed");
    return d.secure_url;
  }

  // Supabase Storage (public bucket "uploads"), used when the site is hosted with Supabase
  const sbUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const sbKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (sbUrl && sbKey) {
    const safe = folder.replace(/[^a-z0-9-]/gi, "") || "misc";
    const key = `${safe}/${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ALLOWED[mime]}`;
    const r = await fetch(`${sbUrl}/storage/v1/object/uploads/${key}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${sbKey}`, apikey: sbKey, "Content-Type": mime, "Cache-Control": "31536000" },
      body: new Uint8Array(buf),
    });
    if (!r.ok) throw new Error("Upload failed – please try again.");
    return `${sbUrl}/storage/v1/object/public/uploads/${key}`;
  }

  const safeFolder = folder.replace(/[^a-z0-9-]/gi, "");

  // Hosted with a database but no cloud photo storage: keep the photo in the database
  if (filesInDatabase()) {
    const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ALLOWED[mime]}`;
    await saveFile(`${safeFolder || "misc"}/${name}`, mime, buf);
    return `/uploads/${safeFolder || "misc"}/${name}`;
  }
  const dir = path.join(process.cwd(), "public", "uploads", safeFolder);
  await fs.mkdir(dir, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ALLOWED[mime]}`;
  await fs.writeFile(path.join(dir, name), buf);
  return `/uploads/${safeFolder}/${name}`;
}
