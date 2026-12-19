import type { GateStatus, Rating } from "@/lib/scoring/rules";
import type { ClaimLabel } from "@/lib/qa/prompt";

const TONE = {
  good: { pill: "bg-emerald-50 text-emerald-800 ring-emerald-600/20", dot: "bg-emerald-500" },
  warn: { pill: "bg-amber-50 text-amber-800 ring-amber-600/25", dot: "bg-amber-500" },
  bad: { pill: "bg-rose-50 text-rose-800 ring-rose-600/20", dot: "bg-rose-500" },
  muted: { pill: "bg-slate-50 text-slate-600 ring-slate-500/20", dot: "bg-slate-400" },
  brand: { pill: "bg-indigo-50 text-indigo-700 ring-indigo-600/20", dot: "bg-indigo-500" },
} as const;
export type Tone = keyof typeof TONE;

export const RATING_TONE: Record<Rating, Tone> = { Yes: "good", Maybe: "warn", No: "muted" };
export const GATE_TONE: Record<GateStatus, Tone> = { Met: "good", Unverified: "warn", "Documented mismatch": "bad" };
const LABEL_TONE: Record<ClaimLabel, Tone> = { Documented: "good", Uncertain: "warn", "Not found in reviewed documents": "muted" };
const GATE_SHORT: Record<GateStatus, string> = { Met: "Met", Unverified: "Unverified", "Documented mismatch": "Mismatch" };

export function Pill({ tone, children, title }: { tone: Tone; children: React.ReactNode; title?: string }) {
  return (
    <span title={title} className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${TONE[tone].pill}`}>
      <span className={`size-1.5 rounded-full ${TONE[tone].dot}`} />
      {children}
    </span>
  );
}

export const RatingBadge = ({ rating }: { rating: Rating }) => <Pill tone={RATING_TONE[rating]}>{rating}</Pill>;
export const GateBadge = ({ status, short = false }: { status: GateStatus; short?: boolean }) => (
  <Pill tone={GATE_TONE[status]} title={status}>{short ? GATE_SHORT[status] : status}</Pill>
);
export const LabelBadge = ({ label }: { label: ClaimLabel }) => <Pill tone={LABEL_TONE[label]}>{label}</Pill>;

/** A quoted excerpt with the resume file and section it came from. */
export function Cited({ fileName, section, excerpt }: { fileName: string; section: string; excerpt: string }) {
  return (
    <figure className="mt-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5">
      <blockquote className="text-sm leading-relaxed text-slate-800">“{excerpt}”</blockquote>
      <figcaption className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
        <span className="font-medium text-slate-600">{fileName}</span>
        <span aria-hidden="true">›</span>
        <span>{section}</span>
      </figcaption>
    </figure>
  );
}
