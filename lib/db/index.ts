import "server-only";
import { promises as fs } from "fs";
import path from "path";
import postgres from "postgres";
import type { CollectionName, Collections } from "@/lib/types";
import { buildSeed } from "./seed";
import { migrate } from "./migrate";

/**
 * Small document-style data layer with two interchangeable backends:
 *  - JSON file (.data/db.json): zero configuration, ideal for local demo.
 *  - PostgreSQL / Supabase (DATABASE_URL): one table per collection,
 *    (id text primary key, data jsonb). See supabase/schema.sql.
 * The rest of the app only uses the functions exported here.
 */

type Doc<K extends CollectionName> = Collections[K];
type Store = { [K in CollectionName]: Doc<K>[] };

const ALL: CollectionName[] = [
  "users", "products", "categories", "orders", "coupons", "reviews", "banners",
  "settings", "subscribers", "notifyRequests", "carts", "messages", "outbox", "passwordResets",
  "chatbot", "chatSessions", "chatSearches",
];

export interface Backend {
  all<K extends CollectionName>(c: K): Promise<Doc<K>[]>;
  get<K extends CollectionName>(c: K, id: string): Promise<Doc<K> | null>;
  put<K extends CollectionName>(c: K, doc: Doc<K>): Promise<void>;
  remove(c: CollectionName, id: string): Promise<void>;
  init(): Promise<void>;
}

/* ───────────── JSON file backend ───────────── */
const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "db.json");

const g = globalThis as unknown as { __acStore?: Store; __acWrite?: Promise<void>; __acInit?: Promise<void> };

const fileBackend: Backend = {
  async init() {
    if (g.__acStore) return;
    try {
      const raw = await fs.readFile(DB_FILE, "utf8");
      g.__acStore = JSON.parse(raw) as Store;
      for (const c of ALL) if (!g.__acStore[c]) (g.__acStore as Record<string, unknown[]>)[c] = [];
    } catch {
      g.__acStore = buildSeed() as Store;
      await persist();
    }
  },
  async all(c) {
    return structuredClone(g.__acStore![c]);
  },
  async get(c, id) {
    const d = g.__acStore![c].find((x) => (x as { id: string }).id === id);
    return d ? structuredClone(d) : null;
  },
  async put(c, doc) {
    const list = g.__acStore![c] as { id: string }[];
    const i = list.findIndex((x) => x.id === (doc as { id: string }).id);
    if (i >= 0) list[i] = structuredClone(doc) as { id: string };
    else list.push(structuredClone(doc) as { id: string });
    await persist();
  },
  async remove(c, id) {
    (g.__acStore as Record<string, { id: string }[]>)[c] = (g.__acStore![c] as { id: string }[]).filter((x) => x.id !== id);
    await persist();
  },
};

async function persist() {
  // serialise writes so concurrent requests never corrupt the file
  const prev = g.__acWrite ?? Promise.resolve();
  g.__acWrite = prev.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmp = DB_FILE + ".tmp";
    await fs.writeFile(tmp, JSON.stringify(g.__acStore));
    await fs.rename(tmp, DB_FILE);
  });
  return g.__acWrite;
}

/* ───────────── PostgreSQL backend ───────────── */
function tableName(c: CollectionName) {
  return "ac_" + c.replace(/[A-Z]/g, (m) => "_" + m.toLowerCase());
}

/** Rows saved by an older version could hold the JSON as a text value; read both shapes. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const asDoc = (v: unknown): any => (typeof v === "string" ? JSON.parse(v) : v);

/**
 * One small pool per server instance, for the Supabase *transaction* pooler (port 6543).
 * At most MAX queries run at once, so a connection never gets a second query before the first
 * finishes – the pooler stalls on such pipelined queries.
 */
const MAX_CONN = 3;
type Sql = { unsafe: (text: string, params?: unknown[]) => Promise<Record<string, unknown>[] & { count: number }> };
function connect(url: string): Sql {
  const pool = postgres(url, { ssl: url.includes("localhost") ? false : "require", max: MAX_CONN, idle_timeout: 20, connect_timeout: 15, prepare: false, onnotice: () => {} });
  let active = 0;
  const waiting: (() => void)[] = [];
  return {
    async unsafe(text, params) {
      if (active >= MAX_CONN) await new Promise<void>((r) => waiting.push(r));
      active++;
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return (await pool.unsafe(text, params as any)) as unknown as Record<string, unknown>[] & { count: number };
      } finally {
        active--;
        waiting.shift()?.();
      }
    },
  };
}

function pgBackend(url: string): Backend {
  const gs = globalThis as unknown as { __acSql?: Sql };
  const sql = (gs.__acSql ??= connect(url));
  return {
    async init() {
      // one round trip for all tables (no parameters → sent as a single simple query)
      await sql.unsafe(
        ALL.map(
          (c) => `create table if not exists ${tableName(c)} (id text primary key, data jsonb not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now());`,
        ).join("\n"),
      );
      const [{ n }] = (await sql.unsafe(`select count(*)::int as n from ${tableName("settings")}`)) as unknown as { n: number }[];
      if (n === 0) {
        const seed = buildSeed() as Store;
        for (const c of ALL) for (const d of seed[c]) await this.put(c, d as never);
      }
    },
    async all(c) {
      const rows = await sql.unsafe(`select data from ${tableName(c)} order by created_at asc`);
      return rows.map((r) => asDoc(r.data));
    },
    async get(c, id) {
      const rows = await sql.unsafe(`select data from ${tableName(c)} where id = $1`, [id]);
      return rows[0] ? asDoc(rows[0].data) : null;
    },
    async put(c, doc) {
      const id = (doc as { id: string }).id;
      await sql.unsafe(
        `insert into ${tableName(c)} (id, data) values ($1, $2::text::jsonb) on conflict (id) do update set data = excluded.data, updated_at = now()`,
        [id, JSON.stringify(doc)],
      );
    },
    async remove(c, id) {
      await sql.unsafe(`delete from ${tableName(c)} where id = $1`, [id]);
    },
  };
}

const backend: Backend = process.env.DATABASE_URL ? pgBackend(process.env.DATABASE_URL) : fileBackend;

async function ready() {
  g.__acInit ??= backend.init().then(() => migrate(backend)).catch((e) => {
    g.__acInit = undefined;
    throw e;
  });
  await g.__acInit;
}

/*
 * Short read cache for whole collections (hosted database only).
 * The database is far from the server, and one page can ask for the same list several times.
 * Identical reads in flight are shared and results are reused for CACHE_MS; any write on this
 * server clears that collection at once. Single-record reads (db.get) – used for stock and
 * orders – always go to the database.
 */
const CACHE_MS = 15_000;
const gc = globalThis as unknown as { __acCache?: Map<CollectionName, { at: number; p: Promise<unknown[]> }> };
const cache = (gc.__acCache ??= new Map());
const useCache = backend !== fileBackend;
function forget(c: CollectionName) {
  cache.delete(c);
}

export const db = {
  async all<K extends CollectionName>(c: K): Promise<Doc<K>[]> {
    await ready();
    if (!useCache) return backend.all(c);
    const hit = cache.get(c);
    if (hit && Date.now() - hit.at < CACHE_MS) return structuredClone(await hit.p) as Doc<K>[];
    const p = backend.all(c);
    cache.set(c, { at: Date.now(), p });
    p.catch(() => cache.get(c)?.p === p && cache.delete(c));
    return structuredClone(await p);
  },
  async get<K extends CollectionName>(c: K, id: string): Promise<Doc<K> | null> {
    await ready();
    return backend.get(c, id);
  },
  async find<K extends CollectionName>(c: K, pred: (d: Doc<K>) => boolean): Promise<Doc<K>[]> {
    return (await this.all(c)).filter(pred);
  },
  async findOne<K extends CollectionName>(c: K, pred: (d: Doc<K>) => boolean): Promise<Doc<K> | null> {
    return (await this.all(c)).find(pred) ?? null;
  },
  async put<K extends CollectionName>(c: K, doc: Doc<K>): Promise<Doc<K>> {
    await ready();
    forget(c);
    await backend.put(c, doc);
    forget(c);
    return doc;
  },
  async update<K extends CollectionName>(c: K, id: string, patch: Partial<Doc<K>>): Promise<Doc<K> | null> {
    const cur = await this.get(c, id);
    if (!cur) return null;
    const next = { ...cur, ...patch } as Doc<K>;
    forget(c);
    await backend.put(c, next);
    forget(c);
    return next;
  },
  async remove(c: CollectionName, id: string) {
    await ready();
    forget(c);
    await backend.remove(c, id);
    forget(c);
  },
};

/* ───────────── Photo files kept in PostgreSQL (hosted sites without Cloudinary / Supabase Storage) ───────────── */
export const filesInDatabase = () => !!process.env.DATABASE_URL;

function fileSql() {
  const url = process.env.DATABASE_URL!;
  const gs = globalThis as unknown as { __acSql?: Sql; __acFilesInit?: Promise<unknown> };
  const sql = (gs.__acSql ??= connect(url));
  gs.__acFilesInit ??= sql.unsafe(
    "create table if not exists ac_files (id text primary key, mime text not null, data bytea not null, created_at timestamptz not null default now())",
  );
  return { sql, ready: gs.__acFilesInit };
}

/** Saves a photo; `key` is "<folder>/<file>.<ext>" and the photo is served at /uploads/<key>. */
export async function saveFile(key: string, mime: string, data: Buffer) {
  const { sql, ready } = fileSql();
  await ready;
  await sql.unsafe("insert into ac_files (id, mime, data) values ($1, $2, $3) on conflict (id) do update set mime = excluded.mime, data = excluded.data", [key, mime, data]);
}

export async function readFile(key: string): Promise<{ mime: string; data: Buffer } | null> {
  const { sql, ready } = fileSql();
  await ready;
  const rows = await sql.unsafe("select mime, data from ac_files where id = $1", [key]);
  return rows[0] ? { mime: rows[0].mime as string, data: rows[0].data as Buffer } : null;
}

export function newId(prefix = "") {
  return prefix + crypto.randomUUID().replace(/-/g, "").slice(0, 16);
}
