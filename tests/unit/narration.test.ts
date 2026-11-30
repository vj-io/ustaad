import { describe, expect, it } from "vitest";
import { assessFromNarration, labelsFromOrder, norm } from "@/lib/narration";
import { SEEDED_SOPS, TRAINEE_CLIPS } from "@/lib/sops";

function segmentsFor(taskKey: string, order: string[]) {
  const sop = SEEDED_SOPS.find((s) => s.id === taskKey)!;
  let t = 1;
  return order.map((id) => {
    const step = sop.steps.find((s) => s.id === id)!;
    const seg = { t_start: t, t_end: t + 4, text: step.quote };
    t += 5.2;
    return seg;
  });
}

describe("assessFromNarration", () => {
  for (const clip of TRAINEE_CLIPS) {
    it(`matches labels for ${clip.file}`, () => {
      const sop = SEEDED_SOPS.find((s) => s.id === clip.task)!;
      const out = assessFromNarration(segmentsFor(clip.task, clip.order), sop.steps);
      const labels = labelsFromOrder(sop.steps.map((s) => s.id), clip.order);
      expect(Object.fromEntries(out.results.map((r) => [r.step_id, r.verdict]))).toEqual(labels);
      expect(out.video_quality).toBe("ok");
    });
  }

  it("skip clip marks s2 skipped and order clip marks s2 out_of_order", () => {
    const steps = SEEDED_SOPS[0].steps;
    const skip = assessFromNarration(segmentsFor("caliper", ["s1", "s3", "s4", "s5", "s6", "s7", "s8"]), steps);
    expect(skip.results.find((r) => r.step_id === "s2")).toMatchObject({ verdict: "skipped", t_start: null });
    const order = assessFromNarration(segmentsFor("caliper", ["s1", "s3", "s2", "s4", "s5", "s6", "s7", "s8"]), steps);
    expect(order.results.find((r) => r.step_id === "s2")?.verdict).toBe("out_of_order");
    expect(order.results.find((r) => r.step_id === "s3")?.verdict).toBe("observed");
  });

  it("empty transcript -> all cannot_tell, poor quality", () => {
    const out = assessFromNarration([], SEEDED_SOPS[0].steps);
    expect(out.video_quality).toBe("poor");
    expect(out.results.every((r) => r.verdict === "cannot_tell")).toBe(true);
  });

  it("observed verdicts carry timestamps", () => {
    const out = assessFromNarration(segmentsFor("caliper", ["s1"]), SEEDED_SOPS[0].steps);
    expect(out.results[0]).toMatchObject({ verdict: "observed", t_start: 1, t_end: 5 });
    expect(out.results[1].verdict).toBe("cannot_tell");
  });

  it("normalises nukta and matras", () => {
    expect(norm("ज़ीरो")).toBe(norm("जीरो"));
    expect(norm("साफ़")).toBe(norm("साफ"));
  });
});
