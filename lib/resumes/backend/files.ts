import "server-only";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Analysis, Backend, ResumeRecord } from "../types";

/**
 * Uploaded resumes hold personal data, so a local run keeps them on this
 * machine under .data/ (git-ignored), one small JSON file per resume.
 */
const DATA_DIR = path.join(process.cwd(), ".data");
const RECORDS_DIR = path.join(DATA_DIR, "resumes");
const CACHE_DIR = path.join(DATA_DIR, "cache");

const recordPath = (id: string) => path.join(RECORDS_DIR, `${id}.json`);
const cachePath = (key: string) => path.join(CACHE_DIR, `${key}.json`);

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

async function listRecords(): Promise<ResumeRecord[]> {
  let names: string[];
  try {
    names = await readdir(RECORDS_DIR);
  } catch {
    return [];
  }
  const records = await Promise.all(names.map((name) => readJson<ResumeRecord>(path.join(RECORDS_DIR, name))));
  return records.filter((record): record is ResumeRecord => record !== null);
}

export const fileBackend: Backend = {
  listRecords,
  getRecord: (id) => readJson<ResumeRecord>(recordPath(id)),
  saveRecords: async (records) => {
    await Promise.all(records.map((record) => writeJson(recordPath(record.id), record)));
  },
  clearRecords: () => rm(RECORDS_DIR, { recursive: true, force: true }),
  getCachedAnalysis: (key) => readJson<Analysis>(cachePath(key)),
  saveCachedAnalysis: (key, analysis) => writeJson(cachePath(key), analysis),
};
