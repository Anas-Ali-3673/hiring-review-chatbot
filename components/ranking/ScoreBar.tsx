import { CRITERIA } from "@/lib/scoring/rules";
import type { Score } from "@/lib/scoring/types";

/** The three scored criteria. Each segment is as wide as its share of the 100 points. */
export const SCORED_SEGMENTS = [
  { key: "materialsInvoicing", short: "Materials invoicing", fill: "bg-indigo-600" },
  { key: "arFollowThrough", short: "AR follow-through", fill: "bg-cyan-500" },
  { key: "payroll", short: "Payroll", fill: "bg-violet-400" },
] as const;

export function ScoreBar({ score, className = "h-1.5" }: { score: Score; className?: string }) {
  return (
    <div className={`flex w-full gap-0.5 ${className}`} role="img" aria-label={`Total ${score.total.toFixed(2)} of 100 points`}>
      {SCORED_SEGMENTS.map((segment) => {
        const { maxPoints } = CRITERIA[segment.key];
        const earned = score.criteria[segment.key].points / maxPoints;
        return (
          <div key={segment.key} className="h-full overflow-hidden rounded-full bg-slate-200" style={{ width: `${maxPoints}%` }}>
            <div className={`h-full rounded-full ${segment.fill}`} style={{ width: `${earned * 100}%` }} />
          </div>
        );
      })}
    </div>
  );
}
