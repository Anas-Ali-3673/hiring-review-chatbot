import "server-only";
import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import type { Analysis, Backend, ResumeRecord } from "../types";

/**
 * A hosted copy runs on many short-lived server instances, so files on disk
 * are not shared between requests. The batch is kept in a private Vercel Blob
 * store instead.
 *
 * The whole batch is one document and the analysis cache is another. That
 * keeps the number of storage operations low (one read and one write per
 * change), which matters on a free plan with a monthly operation limit.
 */
const ACCESS = "private";
const RECORDS_KEY = "batch.json";
const CACHE_KEY = "analysis-cache.json";
const MAX_WRITE_ATTEMPTS = 8;
const RETRY_BASE_MS = 120;

type Doc<T> = Record<string, T>;
interface Loaded<T> {
  doc: Doc<T>;
  etag: string | null;
}

/**
 * A compressed download carries a weak tag (W/"abc"), which a conditional
 * write rejects. The strong form is the same tag without the prefix.
 */
const strongEtag = (etag: string) => etag.replace(/^W\//, "");

/** The last copy this server instance read. The store answers "not modified" when it is still current. */
const lastRead = new Map<string, { doc: unknown; etag: string }>();

async function loadDoc<T>(key: string): Promise<Loaded<T>> {
  const known = lastRead.get(key);
  const result = await get(key, { access: ACCESS, useCache: false, ifNoneMatch: known?.etag });
  if (!result) return { doc: {}, etag: null };
  if (result.statusCode === 304 && known) return { doc: known.doc as Doc<T>, etag: known.etag };
  if (result.statusCode !== 200) return { doc: {}, etag: null };
  const doc = JSON.parse(await new Response(result.stream).text()) as Doc<T>;
  const etag = strongEtag(result.blob.etag);
  lastRead.set(key, { doc, etag });
  return { doc, etag };
}

async function writeDoc<T>(key: string, doc: Doc<T>, etag: string | null): Promise<void> {
  const saved = await put(key, JSON.stringify(doc), {
    access: ACCESS,
    contentType: "application/json",
    allowOverwrite: true,
    ...(etag ? { ifMatch: etag } : {}),
  });
  lastRead.set(key, { doc, etag: strongEtag(saved.etag) });
}

/**
 * Several requests can change the batch at once (three analyses run in
 * parallel). A write only succeeds if the document has not changed since it
 * was read; otherwise it is read again and the change is reapplied.
 * `change` returns null when nothing needs saving.
 */
async function updateDoc<T>(key: string, change: (doc: Doc<T>) => Doc<T> | null): Promise<void> {
  for (let attempt = 1; attempt <= MAX_WRITE_ATTEMPTS; attempt += 1) {
    const { doc, etag } = await loadDoc<T>(key);
    const next = change(doc);
    if (next === null) return;
    try {
      await writeDoc(key, next, etag);
      return;
    } catch (error) {
      if (!(error instanceof BlobPreconditionFailedError)) throw error;
      await new Promise((resolve) => setTimeout(resolve, RETRY_BASE_MS * attempt * (0.5 + Math.random())));
    }
  }
  throw new Error("The batch was being changed by other requests. Please try again.");
}

export const blobBackend: Backend = {
  listRecords: async () => Object.values((await loadDoc<ResumeRecord>(RECORDS_KEY)).doc),
  getRecord: async (id) => (await loadDoc<ResumeRecord>(RECORDS_KEY)).doc[id] ?? null,
  saveRecords: (records) =>
    updateDoc<ResumeRecord>(RECORDS_KEY, (doc) =>
      records.length === 0 ? null : { ...doc, ...Object.fromEntries(records.map((record) => [record.id, record])) },
    ),
  clearRecords: () => updateDoc<ResumeRecord>(RECORDS_KEY, (doc) => (Object.keys(doc).length === 0 ? null : {})),
  getCachedAnalysis: async (key) => (await loadDoc<Analysis>(CACHE_KEY)).doc[key] ?? null,
  saveCachedAnalysis: (key, analysis) =>
    updateDoc<Analysis>(CACHE_KEY, (doc) => (key in doc ? null : { ...doc, [key]: analysis })),
};
