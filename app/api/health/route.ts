import { NextResponse } from "next/server";
import { aiMode } from "@/lib/models";
import { storageKind } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ ok: true, ai_mode: aiMode(), storage: storageKind() });
}
