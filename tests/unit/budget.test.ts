import { describe, expect, it } from "vitest";
import { BudgetExceeded, callModel, resetSpendForTests, spentTodayInr } from "@/lib/models";
import { AssessorOutput, StepResult } from "@/lib/schemas";

describe("budget cap and gateway", () => {
  it("refuses a call that would exceed the daily budget", async () => {
    resetSpendForTests();
    process.env.DAILY_AI_BUDGET_INR = "5";
    await callModel("a", 3, async () => 1);
    expect(spentTodayInr()).toBe(3);
    await expect(callModel("b", 3, async () => 1)).rejects.toBeInstanceOf(BudgetExceeded);
  });
  it("retries once then surfaces the error", async () => {
    resetSpendForTests();
    process.env.DAILY_AI_BUDGET_INR = "500";
    let n = 0;
    await expect(callModel("c", 1, async () => { n++; throw new Error("boom"); })).rejects.toThrow("boom");
    expect(n).toBe(2);
    expect(spentTodayInr()).toBe(0);
  });
});

describe("schemas", () => {
  it("observed verdict without timestamps is rejected", () => {
    expect(StepResult.safeParse({ step_id: "s1", verdict: "observed", t_start: null, t_end: null, evidence: "" }).success).toBe(false);
    expect(StepResult.safeParse({ step_id: "s1", verdict: "skipped", t_start: null, t_end: null, evidence: "" }).success).toBe(true);
  });
  it("assessor output enforces video_quality enum", () => {
    expect(AssessorOutput.safeParse({ results: [], video_quality: "great" }).success).toBe(false);
  });
});
