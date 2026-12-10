import "server-only";
import { MAX_FILE_BYTES, readRows } from "./bulk";

/** Reads the uploaded spreadsheet from a bulk-upload request. */
export async function sheetFromRequest(fd: FormData): Promise<{ rows: ReturnType<typeof readRows>["rows"]; error?: string }> {
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { rows: [], error: "Choose your Excel (.xlsx) or CSV file." };
  if (file.size > MAX_FILE_BYTES) return { rows: [], error: "The file is too large (max 5 MB). Please split it into smaller files." };
  if (!/\.(xlsx|xls|csv)$/i.test(file.name)) return { rows: [], error: "Please upload an Excel (.xlsx) or CSV (.csv) file." };
  return readRows(Buffer.from(await file.arrayBuffer()));
}
