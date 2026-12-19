import type { GateStatus, Rating } from "@/lib/scoring/rules";
import type { ClaimLabel } from "@/lib/qa/prompt";

const BASE = "inline-block whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-medium";

const RATING_STYLE: Record<Rating, string> = {
  Yes: "bg-emerald-100 text-emerald-800",
  Maybe: "bg-amber-100 text-amber-800",
  No: "bg-slate-100 text-slate-600",
};
const GATE_STYLE: Record<GateStatus, string> = {
  Met: "bg-emerald-100 text-emerald-800",
  Unverified: "bg-amber-100 text-amber-800",
  "Documented mismatch": "bg-rose-100 text-rose-800",
};
const LABEL_STYLE: Record<ClaimLabel, string> = {
  Documented: "bg-emerald-100 text-emerald-800",
  Uncertain: "bg-amber-100 text-amber-800",
  "Not found in reviewed documents": "bg-slate-200 text-slate-700",
};

export const RatingBadge = ({ rating }: { rating: Rating }) => <span className={`${BASE} ${RATING_STYLE[rating]}`}>{rating}</span>;
export const GateBadge = ({ status }: { status: GateStatus }) => <span className={`${BASE} ${GATE_STYLE[status]}`}>{status}</span>;
export const LabelBadge = ({ label }: { label: ClaimLabel }) => <span className={`${BASE} ${LABEL_STYLE[label]}`}>{label}</span>;

/** A quoted excerpt with the resume file and section it came from. */
export function Cited({ fileName, section, excerpt }: { fileName: string; section: string; excerpt: string }) {
  return (
    <div className="mt-1 border-l-2 border-slate-300 pl-3 text-sm">
      <p className="text-slate-800">“{excerpt}”</p>
      <p className="text-xs text-slate-500">
        {fileName} › {section}
      </p>
    </div>
  );
}
