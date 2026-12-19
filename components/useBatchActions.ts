"use client";

import { useState } from "react";
import type { ReviewState } from "./types";

const FILES_PER_UPLOAD = 8;
/** Hosts such as Vercel reject request bodies over 4.5 MB, so each upload request stays under this. */
const BYTES_PER_UPLOAD = 3_500_000;
const ANALYSES_AT_ONCE = 3;
const REFRESH_EVERY = 5;

export interface BatchProgress {
  phase: "uploading" | "analysing";
  done: number;
  total: number;
}

function groupForUpload(files: File[]): File[][] {
  const groups: File[][] = [];
  let current: File[] = [];
  let bytes = 0;
  for (const file of files) {
    const isFull = current.length === FILES_PER_UPLOAD || bytes + file.size > BYTES_PER_UPLOAD;
    if (isFull && current.length > 0) {
      groups.push(current);
      current = [];
      bytes = 0;
    }
    current.push(file);
    bytes += file.size;
  }
  if (current.length > 0) groups.push(current);
  return groups;
}

async function uploadInGroups(files: File[], onProgress: (sent: number) => void): Promise<void> {
  let sent = 0;
  for (const group of groupForUpload(files)) {
    const form = new FormData();
    group.forEach((file) => form.append("files", file));
    const response = await fetch("/api/resumes", { method: "POST", body: form });
    if (!response.ok) throw new Error("The upload failed. Please try again.");
    sent += group.length;
    onProgress(sent);
  }
}

async function analyseAll(ids: string[], onProgress: (finished: number) => void): Promise<void> {
  const queue = [...ids];
  let finished = 0;
  const worker = async () => {
    while (queue.length > 0) {
      const id = queue.shift();
      await fetch(`/api/resumes/${id}/analyze`, { method: "POST" }).catch(() => null);
      finished += 1;
      onProgress(finished);
    }
  };
  await Promise.all(Array.from({ length: ANALYSES_AT_ONCE }, worker));
}

/** Upload, analyse and clear, with one progress value the screen can show. */
export function useBatchActions(state: ReviewState, refresh: () => Promise<ReviewState | null>) {
  const [progress, setProgress] = useState<BatchProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function analyseWaiting(current: ReviewState | null) {
    const ids = (current ?? state).waitingIds;
    if (ids.length === 0) return;
    setProgress({ phase: "analysing", done: 0, total: ids.length });
    await analyseAll(ids, (done) => {
      setProgress({ phase: "analysing", done, total: ids.length });
      if (done % REFRESH_EVERY === 0) void refresh();
    });
  }

  async function upload(files: File[]) {
    if (files.length === 0 || progress) return;
    setError(null);
    try {
      setProgress({ phase: "uploading", done: 0, total: files.length });
      await uploadInGroups(files, (done) => setProgress({ phase: "uploading", done, total: files.length }));
      await analyseWaiting(await refresh());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong.");
    } finally {
      setProgress(null);
      await refresh();
    }
  }

  async function analyseRemaining() {
    if (progress) return;
    await analyseWaiting(state);
    setProgress(null);
    await refresh();
  }

  async function clear() {
    await fetch("/api/resumes", { method: "DELETE" });
    await refresh();
  }

  return { progress, error, isBusy: progress !== null, upload, analyseRemaining, clear, dismissError: () => setError(null) };
}

export type BatchActions = ReturnType<typeof useBatchActions>;
