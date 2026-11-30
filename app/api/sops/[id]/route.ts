import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/http";
import { DomainError, getSop, saveSopVersion } from "@/lib/data";
import { StepGraph } from "@/lib/schemas";
import { StoreConflict } from "@/lib/store";

const Id = z.string().regex(/^[A-Za-z0-9_-]+$/);

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!Id.safeParse(id).success) return apiError(400, "bad_request", "Bad SOP id");
  const sop = await getSop(id);
  return sop ? NextResponse.json(sop) : apiError(404, "not_found", "SOP not found");
}

/** Saves edited steps as a new draft version; approved versions are never modified. */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!Id.safeParse(id).success) return apiError(400, "bad_request", "Bad SOP id");
  const parsed = z.object({ steps: StepGraph.shape.steps }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return apiError(400, "bad_request", parsed.error.issues[0]?.message ?? "Invalid steps");
  const base = await getSop(id);
  if (!base) return apiError(404, "not_found", "SOP not found");
  try {
    return NextResponse.json(await saveSopVersion(base, parsed.data.steps));
  } catch (e) {
    if (e instanceof StoreConflict) return apiError(409, "conflict", "That version already exists; reload and retry");
    if (e instanceof DomainError) return apiError(e.status, e.code, e.message);
    throw e;
  }
}
