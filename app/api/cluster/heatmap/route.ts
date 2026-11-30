import { NextResponse } from "next/server";
import { heatmap } from "@/lib/cluster";

export function GET() {
  return NextResponse.json({ synthetic: true, cells: heatmap() });
}
