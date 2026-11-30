import { describe, expect, it } from "vitest";
import { draftStepsFromNarration } from "@/lib/narration-draft";
import { assessFromNarration } from "@/lib/narration";

describe("narration draft capture", () => {
  const segs = [
    { t_start: 1, t_end: 4, text: "पहले माइक्रोमीटर के एनविल साफ़ करो" },
    { t_start: 5, t_end: 5, text: "  " },
    { t_start: 6, t_end: 9, text: "फिर थिंबल घुमाकर ज़ीरो मिलाओ" },
  ];
  it("one draft step per non-empty segment, with timestamps and quote", () => {
    const steps = draftStepsFromNarration(segs);
    expect(steps.map((s) => [s.id, s.t_start, s.t_end, s.quote])).toEqual([
      ["s1", 1, 4, segs[0].text],
      ["s2", 6, 9, segs[2].text],
    ]);
    expect(steps.every((s) => (s.keywords ?? []).length > 0 && !s.safety_critical)).toBe(true);
  });
  it("a draft SOP can grade the same narration back as observed", () => {
    const steps = draftStepsFromNarration(segs);
    const out = assessFromNarration(segs, steps);
    expect(out.results.map((r) => r.verdict)).toEqual(["observed", "observed"]);
  });
});
