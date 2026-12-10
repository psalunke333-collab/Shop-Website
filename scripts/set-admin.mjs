// Sets the admin login to ADMIN_EMAIL / ADMIN_PASSWORD from .env.local (or the environment).
//
//   npm run set-admin
//
// Use it after changing those two values, or to get back in if you forget the password
// and password-reset emails aren't set up yet. With the local database (.data/db.json),
// stop the website first: the running server keeps its own copy in memory.
// Every device that was signed in as admin is signed out.
import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";

function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
  }
}
loadEnv(path.join(process.cwd(), ".env.local"));
loadEnv(path.join(process.cwd(), ".env"));

const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD ?? "";
const stop = (msg) => { console.error(`✗ ${msg}`); process.exit(1); };
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) stop("Set ADMIN_EMAIL in .env.local to a valid email address.");
if (password.length < 10 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) stop("ADMIN_PASSWORD must be at least 10 characters with letters and numbers.");

const hash = await bcrypt.hash(password, 10);

function apply(users) {
  const admin = users.find((u) => u.role === "admin");
  if (!admin) stop("No admin account found in the database.");
  const clash = users.find((u) => u.email === email && u.id !== admin.id);
  if (clash) stop(`${email} already belongs to a customer account. Use a different ADMIN_EMAIL.`);
  const before = admin.email;
  admin.email = email;
  admin.passwordHash = hash;
  admin.sessionVersion = (admin.sessionVersion ?? 0) + 1; // signs out old sessions
  return { admin, before };
}

if (process.env.DATABASE_URL) {
  const { default: postgres } = await import("postgres");
  const url = process.env.DATABASE_URL;
  const sql = postgres(url, { ssl: url.includes("localhost") ? false : "require", max: 1, prepare: false });
  const rows = await sql`select data from ac_users`;
  const { admin, before } = apply(rows.map((r) => r.data));
  await sql`update ac_users set data = ${sql.json(admin)}, updated_at = now() where id = ${admin.id}`;
  await sql.end();
  console.log(`✓ Admin login changed: ${before} → ${email} (PostgreSQL). New password set.`);
} else {
  const file = path.join(process.cwd(), ".data", "db.json");
  if (!fs.existsSync(file)) stop("No database yet – just start the website once; it creates the admin from .env.local.");
  const db = JSON.parse(fs.readFileSync(file, "utf8"));
  const { before } = apply(db.users);
  fs.writeFileSync(file + ".tmp", JSON.stringify(db));
  fs.renameSync(file + ".tmp", file);
  console.log(`✓ Admin login changed: ${before} → ${email}. New password set.`);
  console.log("  Now start the website again (npm start) and log in at /admin/login.");
}
