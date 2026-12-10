import { NextResponse } from "next/server";
import { adminOrNull } from "@/lib/auth";
import { bad } from "@/lib/http";
import { templateCsv, templateWorkbook } from "@/lib/bulk";

/** Downloads the bulk upload template: ?format=csv for CSV, otherwise Excel (.xlsx). */
export async function GET(req: Request) {
  if (!(await adminOrNull())) return bad("Please log in to the admin portal.", 401);
  const csv = new URL(req.url).searchParams.get("format") === "csv";
  if (csv) {
    return new NextResponse("﻿" + (await templateCsv()), {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="aparna-products-template.csv"', "Cache-Control": "no-store" },
    });
  }
  return new NextResponse(new Uint8Array(await templateWorkbook()), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="aparna-products-template.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
