import { describe, expect, it, vi } from "vitest";

// Driver double that mirrors postgres.js + jsonb: a sql.json(obj) parameter is stored as a jsonb object and
// read back as an object; a plain string parameter bound to jsonb is stored as a JSON string (the bug we hit).
const rows = new Map<string, unknown>();
vi.mock("postgres", () => {
  const JSON_TAG = Symbol("json");
  function sqlFn(strings: TemplateStringsArray, ...params: unknown[]) {
    const q = strings.join("?");
    if (q.startsWith("CREATE TABLE")) return Promise.resolve([]);
    if (q.startsWith("INSERT")) {
      const [key, v] = params as [string, unknown];
      if (rows.has(key)) return Promise.resolve(Object.assign([], { count: 0 }));
      const stored = v && typeof v === "object" && JSON_TAG in v ? structuredClone((v as Record<symbol, unknown>)[JSON_TAG]) : v;
      rows.set(key, stored);
      return Promise.resolve(Object.assign([], { count: 1 }));
    }
    if (q.includes("WHERE key = ")) {
      const key = params[0] as string;
      return Promise.resolve(rows.has(key) ? [{ value: structuredClone(rows.get(key)) }] : []);
    }
    const prefix = params[0] as string;
    const keys = [...rows.keys()].filter((k) => k.startsWith(prefix)).sort();
    return Promise.resolve(q.startsWith("SELECT key") ? keys.map((key) => ({ key })) : keys.map((k) => ({ value: structuredClone(rows.get(k)) })));
  }
  sqlFn.json = (v: unknown) => ({ [JSON_TAG]: v });
  return { default: () => sqlFn };
});

describe("store postgres backend (driver mocked beneath the serializer)", () => {
  it("round-trips objects, refuses overwrite, and still reads legacy double-encoded rows", async () => {
    process.env.DATABASE_URL = "postgres://mock";
    const { putOnce, getJson, listJson, StoreConflict } = await import("@/lib/store");
    await putOnce("assessments/a1", { sop_id: "caliper", sop_version: 1 });
    expect(rows.get("assessments/a1")).toEqual({ sop_id: "caliper", sop_version: 1 });
    expect(await getJson("assessments/a1")).toEqual({ sop_id: "caliper", sop_version: 1 });
    await expect(putOnce("assessments/a1", { x: 1 })).rejects.toBeInstanceOf(StoreConflict);
    rows.set("assessments/a0", JSON.stringify({ sop_id: "legacy", sop_version: 1 }));
    expect(await getJson("assessments/a0")).toEqual({ sop_id: "legacy", sop_version: 1 });
    expect(await listJson("assessments/")).toEqual([{ sop_id: "legacy", sop_version: 1 }, { sop_id: "caliper", sop_version: 1 }]);
    delete process.env.DATABASE_URL;
  });
});
