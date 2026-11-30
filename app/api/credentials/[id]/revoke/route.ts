import { NextResponse } from "next/server";
import { z } from "zod";
import { revokeCredential } from "@/lib/data";
import { requireRole } from "@/lib/role";
import { handle } from "@/lib/route";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireRole(["supervisor"]);
  if (denied) return denied;
  try {
    const { id } = await params;
    const { reason } = z.object({ reason: z.string().trim().min(3).max(500) }).parse(await req.json());
    return NextResponse.json(await revokeCredential(id, reason));
  } catch (e) {
    return handle(e);
  }
}
