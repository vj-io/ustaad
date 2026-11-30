"use client";
import { ResultsView } from "./results-view";
import type { Assessment } from "@/lib/data";
import type { Step } from "@/lib/schemas";

export function ResultsClient({ a, steps }: { a: Assessment; steps: Step[] }) {
  return <ResultsView a={a} steps={steps} />;
}
