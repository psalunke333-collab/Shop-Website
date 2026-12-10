import { promises as fs } from "fs";
import path from "path";
import { filesInDatabase, readFile } from "@/lib/db";

/**
 * Serves photos uploaded through the admin portal when no cloud photo storage is configured.
 * (In production `next start` only serves files that were in /public at build time,
 * so photos added later are streamed from public/uploads by this route.)
 */
const ROOT = path.join(process.cwd(), "public", "uploads");
const TYPES: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path;
  // exactly "<folder>/<file>.<ext>", plain names only – no "..", slashes or hidden files
  if (parts.length !== 2 || !/^[a-z0-9-]+$/i.test(parts[0]) || !/^[\w-]+\.(jpe?g|png|webp)$/i.test(parts[1])) {
    return new Response("Not found", { status: 404 });
  }
  const file = path.join(ROOT, parts[0], parts[1]);
  if (!file.startsWith(ROOT + path.sep)) return new Response("Not found", { status: 404 });
  if (filesInDatabase()) {
    const f = await readFile(`${parts[0]}/${parts[1]}`).catch(() => null);
    if (f) {
      return new Response(new Uint8Array(f.data), {
        headers: { "Content-Type": f.mime, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
      });
    }
  }
  try {
    const buf = await fs.readFile(file);
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": TYPES[parts[1].split(".").pop()!.toLowerCase()],
        "Cache-Control": "public, max-age=31536000, immutable", // file names are unique, so they never change
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
