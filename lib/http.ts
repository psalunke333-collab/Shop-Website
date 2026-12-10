import { NextResponse } from "next/server";
import type { ZodType } from "zod";

export const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function parseJson<T>(req: Request, schema: ZodType<T>): Promise<{ data: T } | { error: NextResponse }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { error: bad("Invalid request") };
  }
  const r = schema.safeParse(raw);
  if (!r.success) return { error: bad(r.error.issues[0]?.message ?? "Invalid request") };
  return { data: r.data };
}

export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
