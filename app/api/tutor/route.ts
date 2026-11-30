import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/http";
import { audit, getApprovedSop } from "@/lib/data";
import { SUPERVISOR_EN, SUPERVISOR_HI, composeAnswer, isInjuryQuestion, retrieve } from "@/lib/tutor";
import { translator } from "@/lib/i18n";

const Body = z.object({
  text: z.string().trim().min(1).max(500),
  sop_id: z.string().regex(/^[A-Za-z0-9_-]+$/),
  lang: z.enum(["hi", "en"]).default("hi"),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return apiError(400, "bad_request", "Expected {text, sop_id, lang}");
  const { text, sop_id, lang } = parsed.data;
  const sop = await getApprovedSop(sop_id);
  if (!sop) return apiError(404, "not_found", "No approved SOP with that id");

  if (isInjuryQuestion(text)) {
    await audit("tutor.safety_escalation", "sop", sop.id, { question: text });
    return NextResponse.json({ answer: lang === "hi" ? SUPERVISOR_HI : SUPERVISOR_EN, step_id: null, clip: null, safety: true });
  }
  const hit = retrieve(text, sop.steps);
  if (!hit) {
    return NextResponse.json({ answer: translator(lang)("tutor.not_covered"), step_id: null, clip: null, safety: false });
  }
  const index = sop.steps.findIndex((s) => s.id === hit.step.id);
  return NextResponse.json({
    answer: composeAnswer(hit.step, index, lang),
    step_id: hit.step.id,
    clip: { t_start: hit.step.t_start, t_end: hit.step.t_end },
    safety: false,
  });
}
