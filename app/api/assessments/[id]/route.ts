import { NextResponse } from "next/server";
import { getAssessment, getReview } from "@/lib/data";
import { apiError } from "@/lib/http";
import { handle } from "@/lib/route";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const a = await getAssessment(id);
    if (!a) return apiError(404, "not_found", "Assessment not found");
    return NextResponse.json({ ...a, review: await getReview(id) });
  } catch (e) {
    return handle(e);
  }
}
