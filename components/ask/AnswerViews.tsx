"use client";

import { useState } from "react";
import type { BatchAnswer, BatchResult, SingleAnswer } from "@/lib/qa/ask";
import type { Claim } from "@/lib/qa/claims";
import type { Verdict } from "@/lib/qa/prompt";
import { Cited, LabelBadge } from "../badges";
import { Icon } from "../ui/Icon";
import { EVALUATION_DATE_TEXT } from "../copy";

function ClaimList({ claims }: { claims: Claim[] }) {
  return (
    <ul className="space-y-4">
      {claims.map((claim, position) => (
        <li key={position}>
          <LabelBadge label={claim.label} />
          <p className="mt-1.5 text-sm leading-relaxed text-slate-800">{claim.statement}</p>
          {claim.citation && <Cited {...claim.citation} />}
          {claim.note && (
            <p className="mt-1.5 flex gap-1.5 text-xs text-amber-800">
              <Icon name="info" className="mt-px size-3.5" /> {claim.note}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

export function SingleView({ answer }: { answer: SingleAnswer }) {
  return (
    <div className="space-y-4">
      <p className="flex items-center gap-1.5 text-xs text-slate-500">
        <Icon name="file" className="size-3.5" /> Reviewed 1 resume: <span className="font-medium text-slate-700">{answer.fileName}</span>
      </p>
      <ClaimList claims={answer.claims} />
      {answer.calculatedTenure.length > 0 && (
        <details className="group rounded-lg border border-slate-200">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm font-medium text-slate-700">
            <Icon name="chevronRight" className="transition-transform group-open:rotate-90" />
            Calculated tenure (by code, evaluation date {EVALUATION_DATE_TEXT})
          </summary>
          <ul className="space-y-1 border-t border-slate-200 px-3 py-2.5 text-sm text-slate-600">
            {answer.calculatedTenure.map((line) => (
              <li key={line}>{line.replace(/^- /, "")}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

const VERDICT_TABS: { id: Verdict; label: string; hint: string; active: string }[] = [
  { id: "match", label: "Documented match", hint: "The resume states every part of what you asked.", active: "border-emerald-500 bg-emerald-50 text-emerald-900" },
  { id: "uncertain", label: "Uncertain", hint: "The resume might fit, but a needed fact is missing.", active: "border-amber-500 bg-amber-50 text-amber-900" },
  { id: "no_match", label: "Not found", hint: "Reviewed. The resume does not say this.", active: "border-slate-500 bg-slate-100 text-slate-900" },
];

function ResultItem({ result, name, isOpen }: { result: BatchResult; name: string | undefined; isOpen: boolean }) {
  return (
    <details open={isOpen} className="group rounded-xl border border-slate-200 bg-white">
      <summary className="flex cursor-pointer list-none items-center gap-2.5 px-3.5 py-3">
        <Icon name="chevronRight" className="text-slate-400 transition-transform group-open:rotate-90" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{name ?? result.fileName}</span>
          {name && <span className="block truncate text-xs text-slate-500">{result.fileName}</span>}
        </span>
        <span className="shrink-0 text-xs tabular-nums text-slate-500">{result.claims.length} {result.claims.length === 1 ? "claim" : "claims"}</span>
      </summary>
      <div className="border-t border-slate-200 px-3.5 py-3.5">
        <ClaimList claims={result.claims} />
      </div>
    </details>
  );
}

const OPEN_BY_DEFAULT = 3;

export function BatchView({ answer, names }: { answer: BatchAnswer; names: Map<string, string> }) {
  const byVerdict = (verdict: Verdict) => answer.results.filter((result) => result.verdict === verdict);
  const firstWithResults = VERDICT_TABS.find((tab) => byVerdict(tab.id).length > 0)?.id ?? "match";
  const [active, setActive] = useState<Verdict>(firstWithResults);
  const shown = byVerdict(active);
  const tab = VERDICT_TABS.find((item) => item.id === active) ?? VERDICT_TABS[0];

  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-slate-100 px-3 py-2.5 text-sm">
        <p className="font-medium text-slate-800">
          Reviewed {answer.reviewed} of {answer.inBatch} resumes in the batch. {answer.notAssessed.length} could not be assessed.
        </p>
        {answer.notAssessed.length > 0 && (
          <ul className="mt-1.5 space-y-0.5 text-[13px] text-slate-600">
            {answer.notAssessed.map((item) => (
              <li key={item.fileName}><span className="font-medium text-slate-700">{item.fileName}:</span> {item.reason}</li>
            ))}
          </ul>
        )}
      </div>

      <div role="tablist" aria-label="Results by verdict" className="grid grid-cols-3 gap-2">
        {VERDICT_TABS.map((item) => {
          const isActive = item.id === active;
          return (
            <button key={item.id} type="button" role="tab" aria-selected={isActive} onClick={() => setActive(item.id)} className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${isActive ? item.active : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}>
              <span className="block text-xl font-semibold tabular-nums">{byVerdict(item.id).length}</span>
              <span className="block text-xs font-medium">{item.label}</span>
            </button>
          );
        })}
      </div>

      <p className="text-xs text-slate-500">{tab.hint}</p>
      {shown.length === 0 && <p className="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-sm text-slate-500">No resumes in this group.</p>}
      {active === "no_match" ? (
        <ul className="flex flex-wrap gap-1.5">
          {shown.map((result) => (
            <li key={result.fileName} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700">{names.get(result.fileName) ?? result.fileName}</li>
          ))}
        </ul>
      ) : (
        <div className="space-y-2">
          {shown.map((result, position) => (
            <ResultItem key={result.fileName} result={result} name={names.get(result.fileName)} isOpen={position < OPEN_BY_DEFAULT} />
          ))}
        </div>
      )}
    </div>
  );
}
