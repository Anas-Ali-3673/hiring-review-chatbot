import { NextResponse } from "next/server";
import { z } from "zod";
import { askAboutBatch, askAboutResume } from "@/lib/qa/ask";
import { getRecord, listRecords } from "@/lib/resumes/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const MAX_QUESTION_LENGTH = 500;
const bodySchema = z.object({
  question: z.string().trim().min(3).max(MAX_QUESTION_LENGTH),
  /** Null asks about the whole batch. */
  resumeId: z.string().nullable(),
});

export async function POST(request: Request) {
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Enter a question of 3 to 500 characters." }, { status: 400 });
  const { question, resumeId } = body.data;

  try {
    if (resumeId === null) return NextResponse.json(await askAboutBatch(await listRecords(), question));
    const record = await getRecord(resumeId);
    if (!record) return NextResponse.json({ error: "Resume not found." }, { status: 404 });
    return NextResponse.json(await askAboutResume(record, question));
  } catch (error) {
    const message = error instanceof Error ? error.message : "The question could not be answered.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
