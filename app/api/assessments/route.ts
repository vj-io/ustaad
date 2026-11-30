import { NextResponse } from "next/server";
import { z } from "zod";
import { createAssessment, getApprovedSop, listAssessments, DomainError } from "@/lib/data";
import { assessFromNarration } from "@/lib/narration";
import { clipInfo, scriptSegments } from "@/lib/clips";
import { Segment } from "@/lib/schemas";
import { handle } from "@/lib/route";

const Body = z.object({
  sop_id: z.string().min(1).max(80),
  clip: z.string().regex(/^[a-z0-9_]+$/).optional(),
  segments: z.array(Segment).max(200).optional(),
  trainee_name: z.string().trim().min(1).max(80).optional(),
});

export async function GET() {
  try {
    const all = await listAssessments();
    return NextResponse.json(all.sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? "")));
  } catch (e) {
    return handle(e);
  }
}

export async function POST(req: Request) {
  try {
    const started = Date.now();
    const body = Body.parse(await req.json());
    const sop = await getApprovedSop(body.sop_id);
    if (!sop) throw new DomainError(404, "not_found", "No approved SOP with this id");
    let segments: Segment[];
    let trainee = body.trainee_name ?? "Live attempt (synthetic org)";
    let videoUrl: string | null = null;
    if (body.clip) {
      const s = scriptSegments(body.clip);
      const info = clipInfo(body.clip);
      if (!s || !info) throw new DomainError(404, "not_found", "Unknown seeded clip");
      if (info.task !== sop.task_key) throw new DomainError(400, "wrong_task", "Clip belongs to another task");
      segments = s;
      trainee = info.trainee;
      videoUrl = `/seed/videos/${body.clip}.mp4`;
    } else if (body.segments) {
      segments = body.segments;
    } else {
      throw new DomainError(400, "invalid_input", "Send a seeded clip or narration segments");
    }
    const output = assessFromNarration(segments, sop.steps);
    const a = await createAssessment({ sop, output, mode: "narration", trainee_name: trainee, clip: body.clip ?? null, video_url: videoUrl, segments, cost_inr: 0, latency_ms: Date.now() - started });
    return NextResponse.json(a, { status: 201 });
  } catch (e) {
    return handle(e);
  }
}
