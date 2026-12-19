"use client";

import { Fragment, useState } from "react";
import { CRITERIA } from "@/lib/scoring/rules";
import { GateBadge, RatingBadge } from "./badges";
import { CandidateDetail } from "./CandidateDetail";
import type { Candidate } from "./types";

const points = (value: number) => value.toFixed(2);
const COLUMN_COUNT = 10;

function Row({ candidate, isOpen, onToggle }: { candidate: Candidate; isOpen: boolean; onToggle: () => void }) {
  const c = candidate.score.criteria;
  const flagged = candidate.unusualText.length > 0;
  return (
    <>
      <tr className="cursor-pointer border-t border-slate-200 hover:bg-slate-50" onClick={onToggle} aria-expanded={isOpen}>
        <td className="px-3 py-2 text-center font-semibold tabular-nums">{candidate.rank}</td>
        <td className="px-3 py-2">
          <div className="font-medium">{candidate.name}</div>
          <div className="text-xs text-slate-500">{candidate.fileName}</div>
          {flagged && <div className="mt-0.5 text-xs font-medium text-rose-700">Unusual text found and ignored</div>}
          {candidate.samePersonAs.length > 0 && <div className="mt-0.5 text-xs font-medium text-amber-700">Possibly the same person as {candidate.samePersonAs.join(", ")}</div>}
        </td>
        <td className="px-3 py-2"><RatingBadge rating={c.materialsInvoicing.rating} /> <span className="tabular-nums text-slate-600">{points(c.materialsInvoicing.points)}</span></td>
        <td className="px-3 py-2"><RatingBadge rating={c.arFollowThrough.rating} /> <span className="tabular-nums text-slate-600">{points(c.arFollowThrough.points)}</span></td>
        <td className="px-3 py-2 text-right tabular-nums">{points(candidate.score.arScore)}</td>
        <td className="px-3 py-2"><RatingBadge rating={c.payroll.rating} /> <span className="tabular-nums text-slate-600">{points(c.payroll.points)}</span></td>
        <td className="px-3 py-2"><RatingBadge rating={c.vendorAp.rating} /></td>
        <td className="px-3 py-2"><GateBadge status={candidate.score.gates.accountingDegree.status} /></td>
        <td className="px-3 py-2"><GateBadge status={candidate.score.gates.advancedExcel.status} /></td>
        <td className="px-3 py-2 text-right text-base font-semibold tabular-nums">{points(candidate.total)}</td>
      </tr>
      {isOpen && (
        <tr className="border-t border-slate-200 bg-slate-50">
          <td colSpan={COLUMN_COUNT} className="px-4 py-4">
            <CandidateDetail candidate={candidate} />
          </td>
        </tr>
      )}
    </>
  );
}

export function RankingTable({ ranking }: { ranking: Candidate[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  if (ranking.length === 0) return null;
  const groups = [
    { title: "Meets both gates", rows: ranking.filter((row) => row.meetsBothGates) },
    { title: "Other candidates (a gate is unverified or a documented mismatch)", rows: ranking.filter((row) => !row.meetsBothGates) },
  ];

  return (
    <section className="rounded-lg border border-slate-200 bg-white">
      <div className="p-5 pb-3">
        <h2 className="text-base font-semibold">Ranking ({ranking.length} candidates)</h2>
        <p className="mt-1 text-sm text-slate-600">
          Points are calculated by code from quoted resume text. Click a row to see the evidence. An unverified gate asks for human review; it is not a rejection.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1100px] text-left text-sm">
          <thead className="bg-slate-100 text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-3 py-2 text-center">Rank</th>
              <th className="px-3 py-2">Candidate</th>
              <th className="px-3 py-2">Materials invoicing <span className="normal-case text-slate-400">/ {CRITERIA.materialsInvoicing.maxPoints}</span></th>
              <th className="px-3 py-2">AR follow-through <span className="normal-case text-slate-400">/ {CRITERIA.arFollowThrough.maxPoints}</span></th>
              <th className="px-3 py-2 text-right">AR score <span className="normal-case text-slate-400">/ 75</span></th>
              <th className="px-3 py-2">Payroll <span className="normal-case text-slate-400">/ {CRITERIA.payroll.maxPoints}</span></th>
              <th className="px-3 py-2">Vendor AP <span className="normal-case text-slate-400">0 pts</span></th>
              <th className="px-3 py-2">Accounting degree</th>
              <th className="px-3 py-2">Advanced Excel</th>
              <th className="px-3 py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <Fragment key={group.title}>
                <tr className="border-t border-slate-300 bg-slate-200/60">
                  <td colSpan={COLUMN_COUNT} className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-700">
                    {group.title} ({group.rows.length})
                  </td>
                </tr>
                {group.rows.map((candidate) => (
                  <Row key={candidate.id} candidate={candidate} isOpen={openId === candidate.id} onToggle={() => setOpenId(openId === candidate.id ? null : candidate.id)} />
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
