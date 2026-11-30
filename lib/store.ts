import { promises as fs } from "node:fs";
import path from "node:path";
import postgres from "postgres";

/**
 * Append-only object store. Every key is written once; a second write to the same key throws
 * StoreConflict. Filesystem (.data/) when DATABASE_URL is unset, Postgres (one `records` table) when set.
 */
export class StoreConflict extends Error {}

const KEY = /^[a-z]+(\/[A-Za-z0-9._-]+)+$/;

export function storageKind(): "postgres" | "filesystem" {
  return process.env.DATABASE_URL ? "postgres" : "filesystem";
}

let db: { sql: postgres.Sql; ready: Promise<unknown> } | null = null;

function pg() {
  if (!db) {
    const sql = postgres(process.env.DATABASE_URL!, { ssl: "prefer", max: 3, idle_timeout: 20, onnotice: () => undefined });
    const ready = sql`CREATE TABLE IF NOT EXISTS records (key text PRIMARY KEY, value jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`;
    db = { sql, ready };
  }
  return db;
}

function root(): string {
  return process.env.STORE_DIR ?? path.join(/*turbopackIgnore: true*/ process.cwd(), ".data");
}

/** Rows written by the first deploy hold a JSON string inside jsonb (double-encoded); decode those too. */
function decode<T>(v: unknown): T {
  return (typeof v === "string" ? JSON.parse(v) : v) as T;
}

function checkKey(key: string) {
  if (!KEY.test(key) || key.includes("..")) throw new Error(`bad store key: ${key}`);
}

export async function putOnce(key: string, value: unknown): Promise<void> {
  checkKey(key);
  const body = JSON.stringify(value);
  if (storageKind() === "postgres") {
    const { sql, ready } = pg();
    await ready;
    const res = await sql`INSERT INTO records (key, value) VALUES (${key}, ${sql.json(JSON.parse(body) as postgres.JSONValue)}) ON CONFLICT (key) DO NOTHING`;
    if (res.count === 0) throw new StoreConflict(key);
    return;
  }
  const file = path.join(/*turbopackIgnore: true*/ root(), `${key}.json`);
  await fs.mkdir(path.dirname(file), { recursive: true });
  try {
    await fs.writeFile(file, body, { flag: "wx" });
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "EEXIST") throw new StoreConflict(key);
    throw e;
  }
}

export async function getJson<T>(key: string): Promise<T | null> {
  checkKey(key);
  if (storageKind() === "postgres") {
    const { sql, ready } = pg();
    await ready;
    const rows = await sql<{ value: unknown }[]>`SELECT value FROM records WHERE key = ${key}`;
    return rows[0] ? decode<T>(rows[0].value) : null;
  }
  try {
    return JSON.parse(await fs.readFile(path.join(/*turbopackIgnore: true*/ root(), `${key}.json`), "utf8")) as T;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}

/** Keys (without .json) under a prefix such as "assessments/". */
export async function listKeys(prefix: string): Promise<string[]> {
  if (storageKind() === "postgres") {
    const { sql, ready } = pg();
    await ready;
    const rows = await sql<{ key: string }[]>`SELECT key FROM records WHERE starts_with(key, ${prefix}) ORDER BY key`;
    return rows.map((r) => r.key);
  }
  const dir = path.join(/*turbopackIgnore: true*/ root(), prefix);
  const out: string[] = [];
  async function walk(d: string) {
    let entries: import("node:fs").Dirent[];
    try {
      entries = await fs.readdir(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const p = path.join(/*turbopackIgnore: true*/ d, e.name);
      if (e.isDirectory()) await walk(p);
      else if (e.name.endsWith(".json")) out.push(path.relative(root(), p).replace(/\.json$/, "").split(path.sep).join("/"));
    }
  }
  await walk(dir.endsWith("/") ? dir : path.dirname(path.join(/*turbopackIgnore: true*/ dir, "x")));
  return out.filter((k) => k.startsWith(prefix)).sort();
}

export async function listJson<T>(prefix: string): Promise<T[]> {
  if (storageKind() === "postgres") {
    const { sql, ready } = pg();
    await ready;
    const rows = await sql<{ value: unknown }[]>`SELECT value FROM records WHERE starts_with(key, ${prefix}) ORDER BY key`;
    return rows.map((r) => decode<T>(r.value));
  }
  const keys = await listKeys(prefix);
  const values = await Promise.all(keys.map((k) => getJson<T>(k)));
  return values.filter((v) => v !== null) as T[];
}

export function newId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
