import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/http";
import { requireRole } from "@/lib/role";
import { DomainError, approveSop } from "@/lib/data";
import { StoreConflict } from "@/lib/store";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = await requireRole(["supervisor"]);
  if (denied) return denied;
  const { id } = await ctx.params;
  const parsed = z.object({ version: z.number().int().positive() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success || !/^[A-Za-z0-9_-]+$/.test(id)) return apiError(400, "bad_request", "Expected {version}");
  try {
    const sop = await approveSop(id, parsed.data.version);
    return NextResponse.json({ version: sop.version, status: sop.status });
  } catch (e) {
    if (e instanceof DomainError) return apiError(e.status, e.code, e.message);
    if (e instanceof StoreConflict) return apiError(409, "already_approved", "This version is already approved and locked");
    throw e;
  }
}
