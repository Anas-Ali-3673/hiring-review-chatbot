import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { EXTRACTION_VERSION } from "@/lib/extraction/prompt";
import { backend } from "./backend";
import { readResume } from "./readPdf";
import { findUnusualText } from "./safety";
import type { Analysis, ResumeRecord } from "./types";

export type { Analysis, ResumeRecord } from "./types";

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;

const cacheKey = (sha256: string) => `${sha256}-${EXTRACTION_VERSION}`;

export async function listRecords(): Promise<ResumeRecord[]> {
  const records = await backend.listRecords();
  return records.sort((a, b) => a.uploadedAt.localeCompare(b.uploadedAt) || a.fileName.localeCompare(b.fileName));
}

export const getRecord = (id: string) => backend.getRecord(id);

/** Reads an uploaded file into a record. Unreadable files get a record with the reason. Nothing is stored yet. */
export async function readUpload(fileName: string, bytes: Uint8Array, existing: ResumeRecord[]): Promise<ResumeRecord> {
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const read = await readResume(fileName, bytes);
  const original = existing.find((record) => record.sha256 === sha256 && record.duplicateOfId === null);
  const record: ResumeRecord = {
    id: randomUUID(),
    fileName,
    sha256,
    sizeBytes: bytes.length,
    uploadedAt: new Date().toISOString(),
    read,
    unusualText: read.ok ? findUnusualText(read.text) : [],
    emails: read.ok ? [...new Set((read.text.match(EMAIL) ?? []).map((email) => email.toLowerCase()))] : [],
    duplicateOfId: original?.id ?? null,
    analysis: null,
  };
  return record;
}

/** Stores the records of one upload request together, in a single write. */
export const saveUploads = (records: ResumeRecord[]) => backend.saveRecords(records);

export async function saveAnalysis(record: ResumeRecord, analysis: Analysis): Promise<ResumeRecord> {
  const updated = { ...record, analysis };
  await backend.saveRecords([updated]);
  if (analysis.status === "done") await backend.saveCachedAnalysis(cacheKey(record.sha256), analysis);
  return updated;
}

/** The same file analysed before gives the same facts, without another AI call. */
export const cachedAnalysis = (sha256: string) => backend.getCachedAnalysis(cacheKey(sha256));

export const clearBatch = () => backend.clearRecords();
