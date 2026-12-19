import { NextResponse } from "next/server";
import { clearBatch, listRecords, readUpload, saveUploads, type ResumeRecord } from "@/lib/resumes/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Upload one or more resumes. Each file is read straight away; AI analysis is a separate step. */
export async function POST(request: Request) {
  const form = await request.formData();
  const files = form.getAll("files").filter((entry): entry is File => entry instanceof File);
  if (files.length === 0) return NextResponse.json({ error: "No files were uploaded." }, { status: 400 });

  const records = await listRecords();
  const added: ResumeRecord[] = [];
  for (const file of files) {
    const record = await readUpload(file.name, new Uint8Array(await file.arrayBuffer()), records);
    records.push(record);
    added.push(record);
  }
  await saveUploads(added);
  return NextResponse.json({
    added: added.map((record) => ({ id: record.id, fileName: record.fileName, readable: record.read.ok, duplicate: record.duplicateOfId !== null })),
  });
}

export async function DELETE() {
  await clearBatch();
  return NextResponse.json({ ok: true });
}
