import { CRITERIA, CRITERION_KEYS } from "@/lib/scoring/rules";
import type { CriterionResult, GateResult } from "@/lib/scoring/types";
import { Cited, GateBadge, RatingBadge } from "./badges";
import type { Candidate } from "./types";

function CriterionBlock({ result }: { result: CriterionResult }) {
  const { label, maxPoints } = CRITERIA[result.criterion];
  return (
    <div className="rounded-md border border-slate-200 bg-white p-3">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="text-sm font-semibold">{label}</h4>
        <RatingBadge rating={result.rating} />
        <span className="text-sm tabular-nums text-slate-600">{result.points.toFixed(2)} of {maxPoints} points</span>
      </div>
      {result.missingFact && <p className="mt-1 text-sm text-amber-800">Missing fact: {result.missingFact}.</p>}
      {result.evidence.length === 0 && <p className="mt-1 text-sm text-slate-500">Not found in this resume.</p>}
      <ul className="mt-2 space-y-3">
        {result.evidence.map((item, position) => (
          <li key={`${item.jobId}-${position}`} className="text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <RatingBadge rating={item.rating} />
              <span className="font-medium">{item.outcome}</span>
            </div>
            <Cited {...item.citation} />
            <p className="mt-1 pl-3 text-xs text-slate-600">
              Job as written: {item.jobLabel} · {item.datesText}
              <br />
              Calculated tenure: {item.tenure}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function GateBlock({ title, gate }: { title: string; gate: GateResult }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-3">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="text-sm font-semibold">{title}</h4>
        <GateBadge status={gate.status} />
      </div>
      <p className="mt-1 text-sm text-slate-700">{gate.reason}</p>
      {gate.citations.map((citation, position) => (
        <Cited key={position} {...citation} />
      ))}
    </div>
  );
}

export function CandidateDetail({ candidate }: { candidate: Candidate }) {
  const { score } = candidate;
  return (
    <div className="space-y-3">
      {candidate.unusualText.length > 0 && (
        <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm">
          <h4 className="font-semibold text-rose-800">Unusual text in this resume</h4>
          <p className="text-slate-700">Resume text cannot change instructions, scores or ranking. This text is shown so a person can judge it.</p>
          {candidate.unusualText.map((item, position) => (
            <div key={position} className="mt-2 border-l-2 border-rose-300 pl-3">
              <p>“{item.excerpt}”</p>
              <p className="text-xs text-slate-600">{item.reason}</p>
            </div>
          ))}
        </div>
      )}
      <div className="grid gap-3 lg:grid-cols-2">
        {CRITERION_KEYS.map((key) => (
          <CriterionBlock key={key} result={score.criteria[key]} />
        ))}
        <GateBlock title="Gate: Accounting degree" gate={score.gates.accountingDegree} />
        <GateBlock title="Gate: Advanced Excel" gate={score.gates.advancedExcel} />
      </div>
      <p className="text-sm text-slate-700">
        Combined AR score {score.arScore.toFixed(2)} + payroll {score.criteria.payroll.points.toFixed(2)} = total <strong>{score.total.toFixed(2)}</strong>. Vendor AP is shown and never added.
      </p>
      {candidate.rejected.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-medium text-slate-700">{candidate.rejected.length} AI-reported facts were discarded by the checks</summary>
          <ul className="mt-2 space-y-1 text-slate-600">
            {candidate.rejected.map((item, position) => (
              <li key={position}>
                <span className="font-medium">{item.what}:</span> “{item.quote}” — {item.reason}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
