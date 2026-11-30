import { NextResponse } from "next/server";
import { didDocument, keysFromEnv } from "@/lib/vc";
import { handle } from "@/lib/route";

/** Served at /.well-known/did.json (rewrite in next.config.ts). */
export function GET() {
  try {
    return NextResponse.json(didDocument(keysFromEnv()));
  } catch (e) {
    return handle(e);
  }
}
