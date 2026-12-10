import { NextResponse } from "next/server";
import { getProductsByIds } from "@/lib/data";

export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter(Boolean).slice(0, 30);
  return NextResponse.json({ products: await getProductsByIds(ids) });
}
