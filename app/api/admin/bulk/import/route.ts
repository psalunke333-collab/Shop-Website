import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { adminOrNull, rateLimit } from "@/lib/auth";
import { bad } from "@/lib/http";
import { analyse, importValid } from "@/lib/bulk";
import { sheetFromRequest } from "@/lib/bulk-request";

/**
 * Step 2 of bulk upload: the file is checked again on the server (never trust the browser),
 * then every product without mistakes is saved. Products with mistakes are skipped.
 * `photos` = { "PRODUCT-CODE": ["https://…", …] } – already uploaded through /api/admin/upload.
 */
export async function POST(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return bad("Please log in to the admin portal again.", 401);
  if (!rateLimit(`bulk:${admin.id}`, 60, 3600_000)) return bad("Too many uploads – please wait a few minutes.", 429);
  const fd = await req.formData().catch(() => new FormData());
  const { rows, error } = await sheetFromRequest(fd);
  if (error) return bad(error);
  let photos: Record<string, string[]> = {};
  try {
    const raw = JSON.parse(String(fd.get("photos") ?? "{}"));
    if (raw && typeof raw === "object") for (const [k, v] of Object.entries(raw)) if (Array.isArray(v)) photos[k.toUpperCase()] = v.map(String);
  } catch {
    photos = {};
  }
  const report = await analyse(rows);
  const result = await importValid(report, photos);
  revalidatePath("/", "layout");
  return NextResponse.json(result);
}
