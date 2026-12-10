"use client";

/**
 * Browser-side photo preparation for the admin portal: phone photos (often 5–12 MB) are
 * resized to at most 2000 px and saved as JPEG (~300–700 KB) before uploading, which keeps
 * uploads fast on mobile data and well under the server's size limit.
 */
const MAX_SIDE = 2000;

export async function shrinkPhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/") && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) {
    throw new Error(`"${file.name}" is not a photo.`);
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    if (/^image\/(jpeg|png|webp)$/.test(file.type)) return file; // can't decode here – let the server check it
    throw new Error(`"${file.name}" can't be read. Please use a JPG or PNG photo (on iPhone: Settings → Camera → Formats → Most Compatible).`);
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size < 1.5 * 1024 * 1024 && /^image\/(jpeg|webp)$/.test(file.type)) {
    bitmap.close();
    return file; // already small
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff"; // transparent PNGs → white background
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.86));
  if (!blob) throw new Error(`"${file.name}" couldn't be prepared for upload.`);
  return blob;
}

/** Shrinks and uploads one photo; resolves to its public URL. */
export async function uploadPhoto(file: File): Promise<string> {
  const blob = await shrinkPhoto(file);
  const fd = new FormData();
  fd.set("file", blob, file.name.replace(/\.[^.]+$/, "") + (blob.type === "image/jpeg" ? ".jpg" : ""));
  const r = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const d = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!r.ok || !d.url) throw new Error(d.error ?? "Upload failed – check your internet connection and try again.");
  return d.url;
}
