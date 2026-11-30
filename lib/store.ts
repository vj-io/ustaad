import { promises as fs } from "node:fs";
import path from "node:path";
import { get as blobGet, list as blobList, put as blobPut } from "@vercel/blob";

/**
 * Append-only object store. Every key is written once; a second write to the same key throws
 * StoreConflict. Filesystem (.data/) when BLOB_READ_WRITE_TOKEN is unset, Vercel Blob (private) when set.
 */
export class StoreConflict extends Error {}

const KEY = /^[a-z]+(\/[A-Za-z0-9._-]+)+$/;

export function storageKind(): "blob" | "filesystem" {
  return process.env.BLOB_READ_WRITE_TOKEN ? "blob" : "filesystem";
}

function root(): string {
  return process.env.STORE_DIR ?? path.join(/*turbopackIgnore: true*/ process.cwd(), ".data");
}

function checkKey(key: string) {
  if (!KEY.test(key) || key.includes("..")) throw new Error(`bad store key: ${key}`);
}

export async function putOnce(key: string, value: unknown): Promise<void> {
  checkKey(key);
  const body = JSON.stringify(value);
  if (storageKind() === "blob") {
    try {
      await blobPut(`${key}.json`, body, { access: "private", addRandomSuffix: false, allowOverwrite: false, contentType: "application/json" });
    } catch (e) {
      if (e instanceof Error && /already exists/i.test(e.message)) throw new StoreConflict(key);
      throw e;
    }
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
  if (storageKind() === "blob") {
    const res = await blobGet(`${key}.json`, { access: "private", useCache: false });
    if (!res || !res.stream) return null;
    return JSON.parse(await new Response(res.stream).text()) as T;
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
  if (storageKind() === "blob") {
    const keys: string[] = [];
    let cursor: string | undefined;
    do {
      const page = await blobList({ prefix, cursor, limit: 1000 });
      keys.push(...page.blobs.map((b) => b.pathname.replace(/\.json$/, "")));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return keys.sort();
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
  const keys = await listKeys(prefix);
  const values = await Promise.all(keys.map((k) => getJson<T>(k)));
  return values.filter((v) => v !== null) as T[];
}

export function newId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
