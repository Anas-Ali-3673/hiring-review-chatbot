import { GateBadge, RatingBadge } from "../badges";
import { Icon } from "../ui/Icon";
import type { Candidate } from "../types";
import { ScoreBar } from "./ScoreBar";

const points = (value: number) => value.toFixed(2);

interface RowProps {
  candidate: Candidate;
  isSelected: boolean;
  onOpen: () => void;
}

function Flags({ candidate }: { candidate: Candidate }) {
  return (
    <>
      {candidate.unusualText.length > 0 && (
        <p className="mt-1 flex items-center gap-1 text-xs font-medium text-rose-700">
          <Icon name="flag" className="size-3" /> Unusual text found and ignored
        </p>
      )}
      {candidate.samePersonAs.length > 0 && (
        <p className="mt-1 flex items-center gap-1 text-xs font-medium text-amber-700">
          <Icon name="alert" className="size-3" /> Possibly the same person as {candidate.samePersonAs.join(", ")}
        </p>
      )}
    </>
  );
}

function RatingCell({ candidate, criterion }: { candidate: Candidate; criterion: "materialsInvoicing" | "arFollowThrough" | "payroll" }) {
  const result = candidate.score.criteria[criterion];
  return (
    <td className="px-3 py-3">
      <div className="flex items-center gap-2">
        <RatingBadge rating={result.rating} />
        <span className="text-xs tabular-nums text-slate-500">{points(result.points)}</span>
      </div>
    </td>
  );
}

export function TableRow({ candidate, isSelected, onOpen }: RowProps) {
  const { score } = candidate;
  const onKey = (event: React.KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    onOpen();
  };
  return (
    <tr
      tabIndex={0}
      role="button"
      aria-label={`Open evidence for ${candidate.name}, rank ${candidate.rank}`}
      aria-expanded={isSelected}
      onClick={onOpen}
      onKeyDown={onKey}
      className={`group cursor-pointer border-t border-slate-100 transition-colors ${isSelected ? "bg-indigo-50/60" : "hover:bg-slate-50"}`}
    >
      <td className={`border-l-2 py-3 pl-4 pr-2 text-sm font-semibold tabular-nums text-slate-500 ${isSelected ? "border-indigo-600" : "border-transparent"}`}>{candidate.rank}</td>
      <td className="max-w-[260px] px-3 py-3">
        <p className="truncate font-medium text-slate-900">{candidate.name}</p>
        <p className="truncate text-xs text-slate-500">{candidate.fileName}</p>
        <Flags candidate={candidate} />
      </td>
      <RatingCell candidate={candidate} criterion="materialsInvoicing" />
      <RatingCell candidate={candidate} criterion="arFollowThrough" />
      <td className="px-3 py-3 text-right text-sm tabular-nums text-slate-700">{points(score.arScore)}</td>
      <RatingCell candidate={candidate} criterion="payroll" />
      <td className="px-3 py-3"><RatingBadge rating={score.criteria.vendorAp.rating} /></td>
      <td className="px-3 py-3"><GateBadge status={score.gates.accountingDegree.status} short /></td>
      <td className="px-3 py-3"><GateBadge status={score.gates.advancedExcel.status} short /></td>
      <td className="w-36 px-3 py-3">
        <p className="text-right text-base font-semibold tabular-nums">{points(candidate.total)}</p>
        <ScoreBar score={score} className="mt-1 h-1" />
      </td>
      <td className="pr-3 text-slate-300 group-hover:text-slate-500"><Icon name="chevronRight" /></td>
    </tr>
  );
}

/** The same candidate as a card, for narrow screens where the table does not fit. */
export function CandidateCard({ candidate, isSelected, onOpen }: RowProps) {
  const { score } = candidate;
  return (
    <li>
      <button type="button" onClick={onOpen} aria-expanded={isSelected} className={`block w-full px-4 py-3.5 text-left transition-colors ${isSelected ? "bg-indigo-50/60" : "active:bg-slate-50"}`}>
        <div className="flex items-start gap-3">
          <span className="mt-0.5 w-7 shrink-0 text-sm font-semibold tabular-nums text-slate-500">{candidate.rank}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{candidate.name}</p>
            <p className="truncate text-xs text-slate-500">{candidate.fileName}</p>
            <Flags candidate={candidate} />
          </div>
          <p className="text-lg font-semibold tabular-nums">{points(candidate.total)}</p>
        </div>
        <ScoreBar score={score} className="mt-2.5 h-1" />
        <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-slate-500">
          <div className="flex items-center justify-between gap-2"><dt>Materials</dt><dd><RatingBadge rating={score.criteria.materialsInvoicing.rating} /></dd></div>
          <div className="flex items-center justify-between gap-2"><dt>AR</dt><dd><RatingBadge rating={score.criteria.arFollowThrough.rating} /></dd></div>
          <div className="flex items-center justify-between gap-2"><dt>Payroll</dt><dd><RatingBadge rating={score.criteria.payroll.rating} /></dd></div>
          <div className="flex items-center justify-between gap-2"><dt>Vendor AP</dt><dd><RatingBadge rating={score.criteria.vendorAp.rating} /></dd></div>
          <div className="flex items-center justify-between gap-2"><dt>Degree</dt><dd><GateBadge status={score.gates.accountingDegree.status} short /></dd></div>
          <div className="flex items-center justify-between gap-2"><dt>Excel</dt><dd><GateBadge status={score.gates.advancedExcel.status} short /></dd></div>
        </dl>
      </button>
    </li>
  );
}
