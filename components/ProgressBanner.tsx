import type { BatchProgress } from "./useBatchActions";

const PHASE_TEXT = {
  uploading: { title: "Uploading and reading files", unit: "files" },
  analysing: { title: "Extracting facts with AI", unit: "resumes" },
} as const;

export function ProgressBanner({ progress }: { progress: BatchProgress }) {
  const { title, unit } = PHASE_TEXT[progress.phase];
  const percent = progress.total === 0 ? 0 : Math.round((progress.done / progress.total) * 100);
  return (
    <div role="status" aria-live="polite" className="animate-rise-in rounded-xl border border-indigo-200 bg-indigo-50/70 p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="flex items-center gap-2 text-sm font-semibold text-indigo-950">
          <span className="size-3.5 animate-spin rounded-full border-2 border-indigo-300 border-t-indigo-700" aria-hidden="true" />
          {title}
        </p>
        <p className="text-sm tabular-nums text-indigo-900">
          {progress.done} of {progress.total} {unit} · {percent}%
        </p>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-indigo-200/70">
        <div className="h-full rounded-full bg-indigo-600 transition-[width] duration-300" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2 text-xs text-indigo-900/80">The ranking fills in as resumes finish. You can keep working while this runs.</p>
    </div>
  );
}
