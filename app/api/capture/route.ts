import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/http";
import { captureFixture } from "@/lib/fixtures/capture";
import { createDraftSop } from "@/lib/data";
import { seededSop } from "@/lib/sops";

const Body = z.object({ task_key: z.string().regex(/^[a-z]+$/) });

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return apiError(400, "bad_request", "Expected {task_key}");
  const graph = captureFixture(parsed.data.task_key);
  const base = seededSop(parsed.data.task_key);
  if (!graph || !base) return apiError(404, "not_found", "Pre-computed capture exists only for the seeded master videos");
  const started = Date.now();
  const id = `${base.task_key}-${Math.random().toString(36).slice(2, 8)}`;
  await createDraftSop({
    id,
    task_key: base.task_key,
    name_hi: base.name_hi,
    name_en: base.name_en,
    trade: base.trade,
    master_name: base.master_name,
    org: base.org,
    master_video: base.master_video,
    steps: graph.steps,
  });
  return NextResponse.json({ sop_id: id, mode: "mock", step_graph: graph, cost_inr: 0, latency_ms: Date.now() - started });
}
