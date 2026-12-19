import "server-only";
import { generateJson } from "@/lib/ai/gemini";
import { verifiedFacts } from "@/lib/review/batch";
import type { ResumeRecord } from "@/lib/resumes/store";
import { checkClaims, checkVerdict, type Claim } from "./claims";
import { BATCH_SYSTEM, SINGLE_SYSTEM, batchUser, singleUser, type ResumeBlock, type Verdict } from "./prompt";
import { batchReplySchema, batchResponseSchema, singleReplySchema, singleResponseSchema } from "./schema";

/** Resumes sent to the AI in one call. Small, so that each one gets a careful read. */
const RESUMES_PER_CALL = 6;
const CALLS_AT_ONCE = 3;

type Readable = ResumeRecord & { read: { ok: true; text: string; pageCount: number } };
const isReadable = (record: ResumeRecord): record is Readable => record.read.ok && record.duplicateOfId === null;

function toBlock(record: Readable): ResumeBlock {
  const jobs = verifiedFacts(record)?.facts.jobs ?? [];
  const tenureLines = jobs.map((job) => `- ${job.title} at ${job.employer}, dates as written "${job.datesText}": ${job.tenure.explanation}`);
  return { fileName: record.fileName, text: record.read.text, tenureLines };
}

export interface SingleAnswer {
  kind: "single";
  fileName: string;
  claims: Claim[];
  /** Calculated by code, shown apart from what the resume says. */
  calculatedTenure: string[];
}

export async function askAboutResume(record: ResumeRecord, question: string): Promise<SingleAnswer> {
  if (!isReadable(record)) throw new Error("This file could not be read, so questions about it cannot be answered.");
  const block = toBlock(record);
  const reply = singleReplySchema.parse(
    await generateJson({ system: SINGLE_SYSTEM, user: singleUser(question, block), schema: singleResponseSchema }),
  );
  return { kind: "single", fileName: record.fileName, claims: checkClaims(record.fileName, record.read.text, reply.claims), calculatedTenure: block.tenureLines };
}

export interface BatchResult {
  fileName: string;
  verdict: Verdict;
  claims: Claim[];
}

export interface BatchAnswer {
  kind: "batch";
  inBatch: number;
  reviewed: number;
  notAssessed: { fileName: string; reason: string }[];
  results: BatchResult[];
}

/** Asks about one group of resumes. Returns a result only for resumes the AI actually answered for. */
async function askGroup(question: string, group: Readable[]): Promise<Map<string, BatchResult>> {
  const reply = batchReplySchema.parse(
    await generateJson({ system: BATCH_SYSTEM, user: batchUser(question, group.map(toBlock)), schema: batchResponseSchema }),
  );
  const answered = new Map<string, BatchResult>();
  for (const record of group) {
    const result = reply.results.find((item) => item.file_name.trim() === record.fileName);
    if (!result) continue;
    const claims = checkClaims(record.fileName, record.read.text, result.claims);
    answered.set(record.id, { fileName: record.fileName, verdict: checkVerdict(result.verdict, claims), claims });
  }
  return answered;
}

/** Tries a group, then any resume the AI skipped on its own, so no resume is silently dropped. */
async function reviewGroup(question: string, group: Readable[]): Promise<Map<string, BatchResult>> {
  let answered = new Map<string, BatchResult>();
  try {
    answered = await askGroup(question, group);
  } catch {
    // Fall through: every resume in the group is retried alone below.
  }
  for (const record of group.filter((item) => !answered.has(item.id))) {
    try {
      const alone = await askGroup(question, [record]);
      alone.forEach((result, id) => answered.set(id, result));
    } catch {
      // Left unanswered; reported to the reviewer as not assessed.
    }
  }
  return answered;
}

async function runLimited<T, R>(items: T[], limit: number, task: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await task(items[index]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

/**
 * Checks the question against every resume in the batch and reports how
 * many were reviewed and which could not be assessed.
 */
export async function askAboutBatch(records: ResumeRecord[], question: string): Promise<BatchAnswer> {
  const readable = records.filter(isReadable);
  const notAssessed = records
    .filter((record) => !record.read.ok)
    .map((record) => ({ fileName: record.fileName, reason: record.read.ok ? "" : record.read.reason }));

  const groups: Readable[][] = [];
  for (let start = 0; start < readable.length; start += RESUMES_PER_CALL) groups.push(readable.slice(start, start + RESUMES_PER_CALL));
  const answeredGroups = await runLimited(groups, CALLS_AT_ONCE, (group) => reviewGroup(question, group));

  const results: BatchResult[] = [];
  for (const record of readable) {
    const result = answeredGroups.map((answered) => answered.get(record.id)).find(Boolean);
    if (result) results.push(result);
    else notAssessed.push({ fileName: record.fileName, reason: "The AI did not return an answer for this resume." });
  }
  const duplicates = records.filter((record) => record.read.ok && record.duplicateOfId !== null).length;
  return { kind: "batch", inBatch: records.length - duplicates, reviewed: results.length, notAssessed, results };
}
