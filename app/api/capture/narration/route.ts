import { NextResponse } from "next/server";
import { z } from "zod";
import { createDraftSop, DomainError } from "@/lib/data";
import { draftStepsFromNarration } from "@/lib/narration-draft";
import { Segment } from "@/lib/schemas";
import { handle } from "@/lib/route";

const Body = z.object({ name: z.string().trim().min(2).max(120), segments: z.array(Segment).max(200) });

export async function POST(req: Request) {
  try {
    const started = Date.now();
    const { name, segments } = Body.parse(await req.json());
    const steps = draftStepsFromNarration(segments);
    if (!steps.length) throw new DomainError(400, "no_speech", "No narration was heard; nothing to draft");
    const id = `custom-${Math.random().toString(36).slice(2, 8)}`;
    await createDraftSop({ id, task_key: "custom", name_hi: name, name_en: name, trade: "Custom", master_name: "Master (live recording)", org: "Demo workspace (synthetic org)", master_video: "", steps });
    return NextResponse.json({ sop_id: id, mode: "narration_draft", steps, cost_inr: 0, latency_ms: Date.now() - started }, { status: 201 });
  } catch (e) {
    return handle(e);
  }
}
