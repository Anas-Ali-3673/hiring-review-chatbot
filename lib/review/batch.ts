import type { ResumeRecord } from "@/lib/resumes/store";
import type { UnusualText } from "@/lib/resumes/safety";
import { rankCandidates, type Ranked } from "@/lib/scoring/rank";
import { scoreCandidate } from "@/lib/scoring/score";
import type { Score } from "@/lib/scoring/types";
import { verifyExtraction, type Rejected, type VerifiedExtraction } from "@/lib/extraction/verify";

export interface CandidateRow {
  id: string;
  fileName: string;
  name: string;
  total: number;
  meetsBothGates: boolean;
  score: Score;
  unusualText: UnusualText[];
  rejected: Rejected[];
  /** Other files that look like the same person (same name or email). */
  samePersonAs: string[];
}

export interface NotAssessed {
  id: string;
  fileName: string;
  reason: string;
  kind: "unreadable" | "analysis failed" | "duplicate file" | "waiting for analysis";
}

export interface Review {
  ranking: Ranked<CandidateRow>[];
  notAssessed: NotAssessed[];
  counts: { uploaded: number; scored: number; unreadable: number; failed: number; duplicates: number; waiting: number };
}

const stem = (fileName: string) => fileName.replace(/\.[^.]+$/, "");
const nameKey = (name: string) => name.toLowerCase().replace(/[^\p{L}]/gu, "");

function classify(record: ResumeRecord, records: ResumeRecord[]): NotAssessed | null {
  const base = { id: record.id, fileName: record.fileName };
  if (!record.read.ok) return { ...base, kind: "unreadable", reason: record.read.reason };
  if (record.duplicateOfId) {
    const original = records.find((other) => other.id === record.duplicateOfId);
    return { ...base, kind: "duplicate file", reason: `Same file content as "${original?.fileName ?? "another file"}". It is scored once, under that file.` };
  }
  if (!record.analysis) return { ...base, kind: "waiting for analysis", reason: "The AI has not extracted this resume yet." };
  if (record.analysis.status === "failed") return { ...base, kind: "analysis failed", reason: record.analysis.reason };
  return null;
}

/** Checks the AI's reply against the resume text. Returns null for a resume that is not analysed. */
export function verifiedFacts(record: ResumeRecord): VerifiedExtraction | null {
  if (!record.read.ok || record.analysis?.status !== "done") return null;
  return verifyExtraction(record.fileName, record.read.text, record.analysis.raw);
}

function toRow(record: ResumeRecord): CandidateRow | null {
  const extraction = verifiedFacts(record);
  if (!extraction) return null;
  const score = scoreCandidate(extraction.facts);
  return {
    id: record.id,
    fileName: record.fileName,
    name: extraction.candidateName ?? stem(record.fileName),
    total: score.total,
    meetsBothGates: score.meetsBothGates,
    score,
    unusualText: [
      ...record.unusualText,
      ...extraction.instructionLikeText.map((excerpt) => ({ excerpt, reason: "The AI reported this as text addressed to a reviewing tool. It was ignored." })),
    ],
    rejected: extraction.rejected,
    samePersonAs: [],
  };
}

function markSamePerson(rows: CandidateRow[], records: ResumeRecord[]): void {
  const emailsOf = new Map(records.map((record) => [record.id, record.emails]));
  for (const row of rows) {
    const emails = emailsOf.get(row.id) ?? [];
    row.samePersonAs = rows
      .filter((other) => other.id !== row.id)
      .filter((other) => nameKey(other.name) === nameKey(row.name) || (emailsOf.get(other.id) ?? []).some((email) => emails.includes(email)))
      .map((other) => other.fileName);
  }
}

/** Builds the reviewer's view of a batch: who is ranked, and which files were not assessed and why. */
export function buildReview(records: ResumeRecord[]): Review {
  const notAssessed: NotAssessed[] = [];
  const rows: CandidateRow[] = [];
  for (const record of records) {
    const skipped = classify(record, records);
    if (skipped) notAssessed.push(skipped);
    const row = skipped ? null : toRow(record);
    if (row) rows.push(row);
  }
  markSamePerson(rows, records);
  const count = (kind: NotAssessed["kind"]) => notAssessed.filter((item) => item.kind === kind).length;

  return {
    ranking: rankCandidates(rows),
    notAssessed,
    counts: {
      uploaded: records.length,
      scored: rows.length,
      unreadable: count("unreadable"),
      failed: count("analysis failed"),
      duplicates: count("duplicate file"),
      waiting: count("waiting for analysis"),
    },
  };
}
