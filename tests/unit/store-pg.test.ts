import { describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;

/** Runs only against a real Postgres: TEST_DATABASE_URL=... pnpm test. Writes under the unused "test/" prefix. */
describe.skipIf(!url)("store (postgres backend)", () => {
  it("writes once, refuses overwrite, lists by prefix", async () => {
    process.env.DATABASE_URL = url;
    const { putOnce, getJson, listKeys, listJson, StoreConflict, storageKind } = await import("@/lib/store");
    expect(storageKind()).toBe("postgres");
    const run = `test/${Date.now().toString(36)}`;
    await putOnce(`${run}/v1`, { steps: ["a"] });
    await expect(putOnce(`${run}/v1`, { steps: ["b"] })).rejects.toBeInstanceOf(StoreConflict);
    expect(await getJson(`${run}/v1`)).toEqual({ steps: ["a"] });
    await putOnce(`${run}/v2`, { steps: ["c"] });
    expect(await listKeys(`${run}/`)).toEqual([`${run}/v1`, `${run}/v2`]);
    expect(await listJson(`${run}/`)).toEqual([{ steps: ["a"] }, { steps: ["c"] }]);
    expect(await getJson(`${run}/missing`)).toBeNull();
  }, 30_000);
});
