import { NextResponse } from "next/server";
import { z } from "zod";
import { reviewAssessment } from "@/lib/data";
import { Override } from "@/lib/schemas";
import { requireRole } from "@/lib/role";
import { handle } from "@/lib/route";

const Body = z.object({ overrides: z.array(Override).max(50), confirm: z.literal(true) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireRole(["supervisor"]);
  if (denied) return denied;
  try {
    const { id } = await params;
    const body = Body.parse(await req.json());
    return NextResponse.json(await reviewAssessment(id, body.overrides));
  } catch (e) {
    return handle(e);
  }
}
