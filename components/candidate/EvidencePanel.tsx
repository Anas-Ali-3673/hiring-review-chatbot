"use client";

import { useState } from "react";
import { CRITERIA, CRITERION_KEYS, type CriterionKey } from "@/lib/scoring/rules";
import type { CriterionEvidence, CriterionResult, EvidenceOutcome } from "@/lib/scoring/types";
import { Cited, Pill, RATING_TONE, RatingBadge, type Tone } from "../badges";
import { Icon } from "../ui/Icon";
import type { Candidate } from "../types";

const SHORT_LABEL: Record<CriterionKey, string> = {
  materialsInvoicing: "Materials invoicing",
  arFollowThrough: "AR follow-through",
  payroll: "Payroll",
  vendorAp: "Vendor AP",
};
const OUTCOME_TONE: Record<EvidenceOutcome, Tone> = {
  counted: "good",
  "excluded by tenure": "muted",
  "limited to Maybe: tenure not confirmed": "warn",
  "does not qualify": "muted",
};
const DOT: Record<Tone, string> = { good: "bg-emerald-500", warn: "bg-amber-500", bad: "bg-rose-500", muted: "bg-slate-300", brand: "bg-indigo-500" };

function EvidenceItem({ item }: { item: CriterionEvidence }) {
  return (
    <li className="rounded-xl border border-slate-200 p-3.5">
      <div className="flex flex-wrap items-center gap-2">
        <RatingBadge rating={item.rating} />
        <Pill tone={OUTCOME_TONE[item.outcome]}><span className="first-letter:uppercase">{item.outcome}</span></Pill>
      </div>
      <Cited {...item.citation} />
      <dl className="mt-2.5 space-y-1 text-xs text-slate-600">
        <div className="flex gap-2">
          <dt className="flex w-32 shrink-0 items-center gap-1.5 text-slate-500"><Icon name="briefcase" className="size-3.5" />Job as written</dt>
          <dd className="min-w-0">{item.jobLabel}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="flex w-32 shrink-0 items-center gap-1.5 text-slate-500"><Icon name="calendar" className="size-3.5" />Dates as written</dt>
          <dd className="min-w-0">{item.datesText}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="flex w-32 shrink-0 items-center gap-1.5 text-slate-500"><Icon name="clock" className="size-3.5" />Calculated tenure</dt>
          <dd className="min-w-0 font-medium text-slate-800">{item.tenure}</dd>
        </div>
      </dl>
    </li>
  );
}

function CriterionDetail({ result }: { result: CriterionResult }) {
  const { label, maxPoints } = CRITERIA[result.criterion];
  return (
    <div role="tabpanel" className="mt-4">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="text-sm font-semibold">{label}</h4>
        <RatingBadge rating={result.rating} />
        <span className="text-sm tabular-nums text-slate-600">
          {maxPoints === 0 ? "Shown for context. Never added to the total" : `${result.points.toFixed(2)} of ${maxPoints} points`}
        </span>
      </div>
      {result.missingFact && (
        <p className="mt-2 flex gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <Icon name="info" className="mt-0.5 size-4 text-amber-600" />
          <span><span className="font-semibold">Missing fact:</span> {result.missingFact}.</span>
        </p>
      )}
      {result.evidence.length === 0 && <p className="mt-3 rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-sm text-slate-500">Not found in this resume.</p>}
      <ul className="mt-3 space-y-3">
        {result.evidence.map((item, position) => (
          <EvidenceItem key={`${item.jobId}-${position}`} item={item} />
        ))}
      </ul>
    </div>
  );
}

/** One criterion at a time, so a long resume stays readable. */
export function EvidencePanel({ candidate }: { candidate: Candidate }) {
  const [active, setActive] = useState<CriterionKey>("materialsInvoicing");
  const { criteria } = candidate.score;
  return (
    <section>
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Evidence by criterion</h3>
      <div role="tablist" aria-label="Criteria" className="mt-2 flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
        {CRITERION_KEYS.map((key) => {
          const isActive = key === active;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActive(key)}
              className={`flex flex-1 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors ${isActive ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
            >
              <span className={`size-1.5 rounded-full ${DOT[RATING_TONE[criteria[key].rating]]}`} />
              {SHORT_LABEL[key]}
              <span className="tabular-nums text-slate-400">{criteria[key].evidence.length}</span>
            </button>
          );
        })}
      </div>
      <CriterionDetail result={criteria[active]} />
    </section>
  );
}
