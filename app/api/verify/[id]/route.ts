import { NextResponse, type NextRequest } from "next/server";
import { verifyById } from "@/lib/data";
import { DISCLAIMER } from "@/lib/vc";
import { handle } from "@/lib/route";

/** Served at /verify/:id?format=json (rewrite in next.config.ts). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const r = await verifyById(id, req.nextUrl.searchParams.get("jwt") ?? undefined);
    return NextResponse.json({ ...r, disclaimer: DISCLAIMER }, { status: r.status === "not_found" ? 404 : 200 });
  } catch (e) {
    return handle(e);
  }
}
