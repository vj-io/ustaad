import { describe, expect, it, beforeAll } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

beforeAll(() => {
  process.env.STORE_DIR = mkdtempSync(path.join(tmpdir(), "ustaad-store-"));
  delete process.env.BLOB_READ_WRITE_TOKEN;
});

describe("store", () => {
  it("refuses to overwrite an approved SOP version", async () => {
    const { putOnce, getJson, StoreConflict } = await import("@/lib/store");
    await putOnce("sops/x1/v1", { steps: ["a"] });
    await expect(putOnce("sops/x1/v1", { steps: ["b"] })).rejects.toBeInstanceOf(StoreConflict);
    expect(await getJson("sops/x1/v1")).toEqual({ steps: ["a"] });
  });
  it("lists by prefix and rejects bad keys", async () => {
    const { putOnce, listKeys } = await import("@/lib/store");
    await putOnce("audit/1-a", { a: 1 });
    await putOnce("audit/2-b", { a: 2 });
    expect(await listKeys("audit/")).toEqual(["audit/1-a", "audit/2-b"]);
    await expect(putOnce("../etc/x", {})).rejects.toThrow();
  });
});
