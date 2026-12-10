// One-time copy of the local store (.data/db.json) into the PostgreSQL / Supabase
// database named by DATABASE_URL in .env.local. Run: npm run push-db
// Existing rows with the same id are overwritten; nothing else is deleted.
import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";

function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
loadEnv(path.resolve(".env.local"));

const url = process.env.LIVE_DATABASE_URL || process.env.DATABASE_URL;
if (!url) {
  console.error("LIVE_DATABASE_URL (or DATABASE_URL) is not set in .env.local");
  process.exit(1);
}
const file = path.resolve(".data/db.json");
if (!fs.existsSync(file)) {
  console.error("No local database found at .data/db.json");
  process.exit(1);
}
const store = JSON.parse(fs.readFileSync(file, "utf8"));
const table = (c) => "ac_" + c.replace(/[A-Z]/g, (m) => "_" + m.toLowerCase());

const sql = postgres(url, { ssl: url.includes("localhost") ? false : "require", max: 1, prepare: false });
try {
  for (const [c, docs] of Object.entries(store)) {
    if (!Array.isArray(docs)) continue;
    const t = table(c);
    if (!/^ac_[a-z_]+$/.test(t)) continue;
    await sql.unsafe(
      `create table if not exists ${t} (id text primary key, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now())`,
    );
    let i = 0;
    for (const d of docs) {
      // keep the original order (the app sorts by created_at)
      await sql.unsafe(
        `insert into ${t} (id, data, created_at) values ($1, $2::text::jsonb, now() + ($3 || ' milliseconds')::interval)
         on conflict (id) do update set data = excluded.data, updated_at = now()`,
        [d.id, JSON.stringify(d), String(i++)],
      );
    }
    console.log(`${c}: ${docs.length}`);
  }
  console.log("Done – the online database now matches this computer.");
} finally {
  await sql.end();
}
