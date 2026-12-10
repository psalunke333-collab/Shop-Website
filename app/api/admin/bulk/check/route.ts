import { NextResponse } from "next/server";
import { adminOrNull, rateLimit } from "@/lib/auth";
import { bad } from "@/lib/http";
import { analyse } from "@/lib/bulk";
import { sheetFromRequest } from "@/lib/bulk-request";

/** Step 1 of bulk upload: check the file and report every problem. Nothing is saved. */
export async function POST(req: Request) {
  const admin = await adminOrNull();
  if (!admin) return bad("Please log in to the admin portal again.", 401);
  if (!rateLimit(`bulk:${admin.id}`, 60, 3600_000)) return bad("Too many uploads – please wait a few minutes.", 429);
  const { rows, error } = await sheetFromRequest(await req.formData().catch(() => new FormData()));
  if (error) return bad(error);
  const report = await analyse(rows);
  // the browser only needs the summary, not the full product input
  return NextResponse.json({ ...report, products: report.products.map(({ input: _i, existingId: _e, ...p }) => ({ ...p, ready: !!_i })) });
}
