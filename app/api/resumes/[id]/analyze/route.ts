import { NextResponse } from "next/server";
import { modelName } from "@/lib/ai/gemini";
import { extractFacts } from "@/lib/extraction/extract";
import { cachedAnalysis, getRecord, saveAnalysis, type Analysis } from "@/lib/resumes/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Runs the AI extraction for one resume. A failure is recorded as a failure, never as a score of zero. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const record = await getRecord(id);
  if (!record) return NextResponse.json({ error: "Resume not found." }, { status: 404 });
  if (!record.read.ok || record.duplicateOfId) return NextResponse.json({ status: "skipped" });
  if (record.analysis?.status === "done") return NextResponse.json({ status: "done" });

  const cached = await cachedAnalysis(record.sha256);
  if (cached?.status === "done") {
    await saveAnalysis(record, cached);
    return NextResponse.json({ status: "done", cached: true });
  }

  let analysis: Analysis;
  try {
    const raw = await extractFacts(record.fileName, record.read.text);
    analysis = { status: "done", raw, model: modelName(), analysedAt: new Date().toISOString() };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "The AI extraction failed.";
    analysis = { status: "failed", reason: `The AI could not extract this resume: ${reason}`, analysedAt: new Date().toISOString() };
  }
  await saveAnalysis(record, analysis);
  return NextResponse.json({ status: analysis.status });
}
