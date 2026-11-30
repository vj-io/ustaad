import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import QRCode from "qrcode";
import { issueForAssessment } from "@/lib/data";
import { requireRole } from "@/lib/role";
import { handle } from "@/lib/route";

export async function POST(req: NextRequest) {
  const denied = await requireRole(["supervisor"]);
  if (denied) return denied;
  try {
    const { assessment_id } = z.object({ assessment_id: z.string().min(1).max(64) }).parse(await req.json());
    const rec = await issueForAssessment(assessment_id);
    const qr_svg = await QRCode.toString(`${req.nextUrl.origin}/verify/${rec.id}?t=${rec.jwt}`, { type: "svg", margin: 1 });
    return NextResponse.json({ id: rec.id, jwt: rec.jwt, qr_svg }, { status: 201 });
  } catch (e) {
    return handle(e);
  }
}
