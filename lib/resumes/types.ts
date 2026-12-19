import type { RawExtraction } from "@/lib/extraction/schema";
import type { ReadResult } from "./readPdf";
import type { UnusualText } from "./safety";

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

/** Where a batch is kept. Local runs use files; a hosted copy needs storage shared by every server instance. */
export interface Backend {
  listRecords(): Promise<ResumeRecord[]>;
  getRecord(id: string): Promise<ResumeRecord | null>;
  /** Adds or replaces records in one write. */
  saveRecords(records: ResumeRecord[]): Promise<void>;
  clearRecords(): Promise<void>;
  getCachedAnalysis(key: string): Promise<Analysis | null>;
  saveCachedAnalysis(key: string, analysis: Analysis): Promise<void>;
}
