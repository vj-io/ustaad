import { describe, expect, it } from "vitest";
import { DEMO_MESSAGES, clampChapter, demoT, fill, skipPoints, tamperToken } from "@/lib/demo-tour";
import skip from "@/seed/scripts/trainee_caliper_skip_1.json";

describe("demo tour helpers", () => {
  it("hi and en message files have the same keys", () => {
    expect(Object.keys(DEMO_MESSAGES.hi).sort()).toEqual(Object.keys(DEMO_MESSAGES.en).sort());
    expect(demoT(DEMO_MESSAGES.hi)("ch2.stamp", { v: 1 })).toBe("स्वीकृत v1 · लॉक");
  });

  it("clamps chapters and fills bars", () => {
    expect(clampChapter(-1)).toBe(0);
    expect(clampChapter(9)).toBe(5);
    expect(fill(0, 2, 4)).toBe(0);
    expect(fill(3, 2, 4)).toBe(0.5);
    expect(fill(Infinity, 2, 4)).toBe(1);
  });

  it("places a skipped step at the start of the next heard step (seeded skip clip)", () => {
    const heard = new Map(skip.segments.map((s) => [s.step_id, s]));
    const results = ["s1", "s2", "s3", "s4"].map((id) => {
      const s = heard.get(id);
      return { step_id: id, verdict: s ? ("observed" as const) : ("skipped" as const), t_start: s?.t_start ?? null, t_end: s?.t_end ?? null };
    });
    expect(skipPoints(results)).toEqual([{ step_id: "s2", at: heard.get("s3")!.t_start }]);
    expect(skipPoints([{ step_id: "s9", verdict: "skipped", t_start: null, t_end: null }])).toEqual([{ step_id: "s9", at: 0 }]);
  });

  it("tampers exactly one payload character", () => {
    const jwt = "eyJhbGciOiJFUzI1NiJ9.eyJzdWIiOiJBQUFBIiwic2NvcmUiOjF9.c2lnbmF0dXJl";
    const r = tamperToken(jwt);
    expect(r.token).not.toBe(jwt);
    expect(r.token.length).toBe(jwt.length);
    expect([...r.token].filter((c, i) => c !== jwt[i])).toHaveLength(1);
    expect(r.token[r.index]).toBe(r.to);
    expect(jwt[r.index]).toBe(r.from);
    expect(r.token.split(".")[0]).toBe(jwt.split(".")[0]);
    expect(r.token.split(".")[2]).toBe(jwt.split(".")[2]);
  });
});
