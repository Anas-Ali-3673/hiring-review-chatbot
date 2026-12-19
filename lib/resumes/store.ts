import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { RawExtraction } from "@/lib/extraction/schema";
import { EXTRACTION_VERSION } from "@/lib/extraction/prompt";
import { readResume, type ReadResult } from "./readPdf";
import { findUnusualText, type UnusualText } from "./safety";

/**
 * Uploaded resumes hold personal data, so they stay on this machine under
 * .data/ (git-ignored). A small JSON file per resume is enough for a batch
 * of a few hundred; a real deployment would use a database.
 */
const DATA_DIR = path.join(process.cwd(), ".data");
const RECORDS_DIR = path.join(DATA_DIR, "resumes");
const CACHE_DIR = path.join(DATA_DIR, "cache");

export type Analysis =
  /** The AI's reply as received. It is checked against the resume and scored every time it is read. */
  | { status: "done"; raw: RawExtraction; model: string; analysedAt: string }
  | { status: "failed"; reason: string; analysedAt: string };

export interface ResumeRecord {
  id: string;
  fileName: string;
  sha256: string;
  sizeBytes: number;
  uploadedAt: string;
  read: ReadResult;
  unusualText: UnusualText[];
  emails: string[];
  /** Set when a file with exactly the same content is already in the batch. */
  duplicateOfId: string | null;
  analysis: Analysis | null;
}

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;

const recordPath = (id: string) => path.join(RECORDS_DIR, `${id}.json`);
const cachePath = (sha256: string) => path.join(CACHE_DIR, `${sha256}-${EXTRACTION_VERSION}.json`);

async function readJson<T>(file: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as T;
  } catch {
    return null;
  }
}

async function writeJson(file: string, value: unknown): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(value));
}

export async function listRecords(): Promise<ResumeRecord[]> {
  let names: string[];
  try {
    names = await readdir(RECORDS_DIR);
  } catch {
    return [];
  }
  const records = await Promise.all(names.map((name) => readJson<ResumeRecord>(path.join(RECORDS_DIR, name))));
  return records
    .filter((record): record is ResumeRecord => record !== null)
    .sort((a, b) => a.uploadedAt.localeCompare(b.uploadedAt) || a.fileName.localeCompare(b.fileName));
}

export const getRecord = (id: string) => readJson<ResumeRecord>(recordPath(id));

/** Reads an uploaded file and stores it. Unreadable files are stored with the reason. */
export async function addResume(fileName: string, bytes: Uint8Array, existing: ResumeRecord[]): Promise<ResumeRecord> {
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
  await writeJson(recordPath(record.id), record);
  return record;
}

export async function saveAnalysis(record: ResumeRecord, analysis: Analysis): Promise<ResumeRecord> {
  const updated = { ...record, analysis };
  await writeJson(recordPath(record.id), updated);
  if (analysis.status === "done") await writeJson(cachePath(record.sha256), analysis);
  return updated;
}

/** The same file analysed before gives the same facts, without another AI call. */
export const cachedAnalysis = (sha256: string) => readJson<Analysis>(cachePath(sha256));

export async function clearBatch(): Promise<void> {
  await rm(RECORDS_DIR, { recursive: true, force: true });
}
