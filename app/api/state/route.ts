import { NextResponse } from "next/server";
import { loadReviewState } from "@/lib/review/state";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The whole reviewer view: ranking, files not assessed, and which resumes still wait for analysis. */
export async function GET() {
  return NextResponse.json(await loadReviewState());
}
