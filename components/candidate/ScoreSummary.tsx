import { CRITERIA } from "@/lib/scoring/rules";
import type { GateResult, Score } from "@/lib/scoring/types";
import { Cited, GateBadge, RatingBadge } from "../badges";
import { SCORED_SEGMENTS, ScoreBar } from "../ranking/ScoreBar";

export function ScoreSummary({ score }: { score: Score }) {
  return (
    <section className="rounded-xl border border-slate-200 p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total</p>
          <p className="whitespace-nowrap text-3xl font-semibold tabular-nums tracking-tight">
            {score.total.toFixed(2)}
            <span className="text-base font-normal text-slate-400"> / 100</span>
          </p>
        </div>
        <p className="text-xs text-slate-500 sm:text-right">
          AR score {score.arScore.toFixed(2)} + payroll {score.criteria.payroll.points.toFixed(2)}
          <br />
          Vendor AP is shown and never added
        </p>
      </div>
      <ScoreBar score={score} className="mt-3 h-2" />
      <ul className="mt-3 space-y-1.5">
        {SCORED_SEGMENTS.map((segment) => {
          const result = score.criteria[segment.key];
          return (
            <li key={segment.key} className="flex items-center gap-2 text-sm">
              <span className={`size-2 rounded-full ${segment.fill}`} />
              <span className="text-slate-700">{segment.short}</span>
              <RatingBadge rating={result.rating} />
              <span className="ml-auto tabular-nums text-slate-600">
                {result.points.toFixed(2)} <span className="text-slate-400">/ {CRITERIA[segment.key].maxPoints}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function GateCard({ title, gate }: { title: string; gate: GateResult }) {
  return (
    <div className="rounded-xl border border-slate-200 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold">{title}</h4>
        <GateBadge status={gate.status} />
      </div>
      <p className="mt-1.5 text-sm text-slate-600">{gate.reason}</p>
      {gate.citations.map((citation, position) => (
        <Cited key={position} {...citation} />
      ))}
    </div>
  );
}

export function GateSummary({ score }: { score: Score }) {
  return (
    <section>
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Gates</h3>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <GateCard title="Accounting degree" gate={score.gates.accountingDegree} />
        <GateCard title="Advanced Excel" gate={score.gates.advancedExcel} />
      </div>
    </section>
  );
}
