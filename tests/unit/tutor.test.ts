import { describe, expect, it } from "vitest";
import { composeAnswer, isInjuryQuestion, retrieve } from "@/lib/tutor";
import { seededSop } from "@/lib/sops";

const cases: [string, string, string][] = [
  ["caliper", "कैलिपर में ज़ीरो एरर कैसे चेक करें?", "s2"],
  ["caliper", "जबड़े कैसे साफ़ करें?", "s1"],
  ["caliper", "लॉक स्क्रू कब ढीला करना है?", "s3"],
  ["caliper", "बोल्ट को कैसे रखना है?", "s4"],
  ["caliper", "मेन स्केल रीडिंग कैसे पढ़ें?", "s6"],
  ["caliper", "रीडिंग कार्ड पर कैसे लिखें?", "s8"],
  ["extinguisher", "प्रेशर गेज में सुई कहाँ होनी चाहिए?", "s1"],
  ["extinguisher", "नोज़ल आग में कहाँ रखें?", "s3"],
  ["grinder", "टूल रेस्ट का गैप कितना होना चाहिए?", "s3"],
  ["grinder", "ग्राइंडर चालू करते समय कहाँ खड़े हों?", "s5"],
];

describe("tutor retrieval", () => {
  for (const [sop, q, expected] of cases) {
    it(`${q} -> ${expected}`, () => {
      expect(retrieve(q, seededSop(sop)!.steps)?.step.id).toBe(expected);
    });
  }
  it("flags injury questions", () => {
    expect(isInjuryQuestion("हाथ में चोट लग गई तो क्या करूँ?")).toBe(true);
    expect(isInjuryQuestion("ज़ीरो एरर क्या है?")).toBe(false);
  });
  it("answers in 60 words or fewer and stays on the step", () => {
    const steps = seededSop("caliper")!.steps;
    const a = composeAnswer(steps[1], 1, "hi");
    expect(a.split(/\s+/).length).toBeLessThanOrEqual(60);
    expect(a).toContain(steps[1].quote);
  });
});
