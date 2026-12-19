"use client";

import { useRef, useState } from "react";
import type { ReviewState } from "./types";

const FILES_PER_UPLOAD = 8;
const ANALYSES_AT_ONCE = 3;

interface Props {
  state: ReviewState;
  onChange: () => Promise<ReviewState | null>;
}

async function uploadInGroups(files: File[], onProgress: (sent: number) => void): Promise<void> {
  for (let start = 0; start < files.length; start += FILES_PER_UPLOAD) {
    const form = new FormData();
    files.slice(start, start + FILES_PER_UPLOAD).forEach((file) => form.append("files", file));
    const response = await fetch("/api/resumes", { method: "POST", body: form });
    if (!response.ok) throw new Error("The upload failed. Please try again.");
    onProgress(Math.min(files.length, start + FILES_PER_UPLOAD));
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

export function UploadPanel({ state, onChange }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = status !== null;

  async function analyseWaiting(current: ReviewState | null) {
    const ids = (current ?? state).waitingIds;
    if (ids.length === 0) return;
    await analyseAll(ids, (finished) => {
      setStatus(`Extracting facts with AI: ${finished} of ${ids.length} resumes`);
      if (finished % 5 === 0) void onChange();
    });
  }

  async function handleFiles(list: FileList | null) {
    const files = Array.from(list ?? []);
    if (files.length === 0) return;
    setError(null);
    try {
      setStatus(`Uploading 0 of ${files.length} files`);
      await uploadInGroups(files, (sent) => setStatus(`Uploading ${sent} of ${files.length} files`));
      await analyseWaiting(await onChange());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong.");
    } finally {
      setStatus(null);
      if (input.current) input.current.value = "";
      await onChange();
    }
  }

  async function retryWaiting() {
    setStatus("Starting");
    await analyseWaiting(state);
    setStatus(null);
    await onChange();
  }

  async function clearBatch() {
    if (!window.confirm("Remove every resume in this batch?")) return;
    await fetch("/api/resumes", { method: "DELETE" });
    await onChange();
  }

  const { counts } = state;
  const waiting = counts.waiting + counts.failed;

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="text-base font-semibold">Resumes</h2>
      <p className="mt-1 text-sm text-slate-600">Upload one or many PDF resumes. Each file is read first; files that cannot be read are listed and never scored.</p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className={`cursor-pointer rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white ${busy ? "pointer-events-none opacity-50" : "hover:bg-slate-700"}`}>
          Upload resumes
          <input ref={input} type="file" accept="application/pdf,.pdf" multiple className="sr-only" disabled={busy} onChange={(event) => void handleFiles(event.target.files)} />
        </label>
        {waiting > 0 && !busy && (
          <button type="button" onClick={() => void retryWaiting()} className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50">
            Analyse {waiting} waiting
          </button>
        )}
        {counts.uploaded > 0 && (
          <>
            <a href="/api/export" className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50">
              Export to Excel
            </a>
            <button type="button" onClick={() => void clearBatch()} disabled={busy} className="rounded-md px-3 py-2 text-sm text-rose-700 hover:bg-rose-50 disabled:opacity-50">
              Clear batch
            </button>
          </>
        )}
      </div>

      {status && <p className="mt-3 text-sm font-medium text-slate-800" role="status">{status}…</p>}
      {error && <p className="mt-3 text-sm text-rose-700" role="alert">{error}</p>}

      {counts.uploaded > 0 && (
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
          {[
            ["Uploaded", counts.uploaded],
            ["Scored", counts.scored],
            ["Unreadable", counts.unreadable],
            ["Duplicate files", counts.duplicates],
            ["Waiting or failed", waiting],
          ].map(([label, value]) => (
            <div key={label} className="rounded-md bg-slate-50 px-3 py-2">
              <dt className="text-xs text-slate-500">{label}</dt>
              <dd className="text-lg font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
