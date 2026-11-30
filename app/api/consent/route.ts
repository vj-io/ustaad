import { NextResponse } from "next/server";
import { z } from "zod";
import { recordConsent } from "@/lib/data";
import { getRole } from "@/lib/role";
import { handle } from "@/lib/route";

export async function POST(req: Request) {
  try {
    const { scope } = z.object({ scope: z.string().min(1).max(100) }).parse(await req.json());
    const id = await recordConsent(scope, await getRole());
    return NextResponse.json({ id }, { status: 201 });
  } catch (e) {
    return handle(e);
  }
}
