"use client";

import { Fragment, useState } from "react";
import { CRITERIA } from "@/lib/scoring/rules";
import { CandidateDrawer } from "../candidate/CandidateDrawer";
import { Icon } from "../ui/Icon";
import type { Candidate } from "../types";
import { applyFilters, type FilterId } from "./filters";
import { CandidateCard, TableRow } from "./RankingRows";
import { RankingToolbar } from "./RankingToolbar";
import { SCORED_SEGMENTS } from "./ScoreBar";

const COLUMN_COUNT = 11;
const AR_SCORE_MAX = CRITERIA.materialsInvoicing.maxPoints + CRITERIA.arFollowThrough.maxPoints;

const GROUPS = [
  { title: "Meets both gates", hint: "Ranked first, as the rules require", test: (row: Candidate) => row.meetsBothGates },
  { title: "Other candidates", hint: "A gate is unverified or a documented mismatch. Unverified asks for human review; it is not a rejection", test: (row: Candidate) => !row.meetsBothGates },
] as const;

const Max = ({ children }: { children: React.ReactNode }) => <span className="font-normal normal-case text-slate-400"> {children}</span>;

function TableHead() {
  return (
    <thead className="whitespace-nowrap bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
      <tr>
        <th scope="col" className="py-2.5 pl-4 pr-2">#</th>
        <th scope="col" className="px-3 py-2.5">Candidate</th>
        <th scope="col" className="px-3 py-2.5">Materials invoicing<Max>/ {CRITERIA.materialsInvoicing.maxPoints}</Max></th>
        <th scope="col" className="px-3 py-2.5">AR follow-through<Max>/ {CRITERIA.arFollowThrough.maxPoints}</Max></th>
        <th scope="col" className="px-3 py-2.5 text-right">AR score<Max>/ {AR_SCORE_MAX}</Max></th>
        <th scope="col" className="px-3 py-2.5">Payroll<Max>/ {CRITERIA.payroll.maxPoints}</Max></th>
        <th scope="col" className="px-3 py-2.5">Vendor AP<Max>0 pts</Max></th>
        <th scope="col" className="px-3 py-2.5">Degree gate</th>
        <th scope="col" className="px-3 py-2.5">Excel gate</th>
        <th scope="col" className="px-3 py-2.5 text-right">Total<Max>/ 100</Max></th>
        <th scope="col" className="w-8"><span className="sr-only">Open</span></th>
      </tr>
    </thead>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-200 px-4 py-2.5 text-xs text-slate-500">
      <span>Score bar:</span>
      {SCORED_SEGMENTS.map((segment) => (
        <span key={segment.key} className="flex items-center gap-1.5">
          <span className={`size-2 rounded-full ${segment.fill}`} />
          {segment.short} ({CRITERIA[segment.key].maxPoints})
        </span>
      ))}
      <span className="sm:ml-auto">Points are calculated by code from quoted resume text.</span>
    </div>
  );
}

interface Props {
  ranking: Candidate[];
  onAsk: (candidateId: string) => void;
}

export function RankingView({ ranking, onAsk }: Props) {
  const [filterId, setFilterId] = useState<FilterId>("all");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const rows = applyFilters(ranking, filterId, search);
  const openIndex = rows.findIndex((row) => row.id === openId);
  const open = openIndex === -1 ? ranking.find((row) => row.id === openId) ?? null : rows[openIndex];
  const groups = GROUPS.map((group) => ({ ...group, rows: rows.filter(group.test) })).filter((group) => group.rows.length > 0);

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <RankingToolbar ranking={ranking} filterId={filterId} search={search} shown={rows.length} onFilter={setFilterId} onSearch={setSearch} />

      {rows.length === 0 && (
        <div className="px-6 py-14 text-center">
          <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <Icon name="search" className="size-5" />
          </span>
          <p className="mt-3 text-sm font-semibold">No candidates match</p>
          <p className="mt-1 text-sm text-slate-500">Try another name or clear the filter.</p>
        </div>
      )}

      <div className="relative hidden overflow-x-auto md:block">
        <table className="w-full min-w-[1120px] text-left text-sm">
          <TableHead />
          <tbody>
            {groups.map((group) => (
              <Fragment key={group.title}>
                <tr className="border-t border-slate-200 bg-slate-50/80">
                  <th scope="colgroup" colSpan={COLUMN_COUNT} className="px-4 py-2 text-left text-xs font-normal text-slate-500">
                    <span className="font-semibold text-slate-800">{group.title}</span>
                    <span className="ml-1.5 rounded-full bg-slate-200 px-1.5 py-0.5 font-medium tabular-nums text-slate-700">{group.rows.length}</span>
                    <span className="ml-2">{group.hint}</span>
                  </th>
                </tr>
                {group.rows.map((candidate) => (
                  <TableRow key={candidate.id} candidate={candidate} isSelected={openId === candidate.id} onOpen={() => setOpenId(candidate.id)} />
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      <div className="md:hidden">
        {groups.map((group) => (
          <Fragment key={group.title}>
            <p className="border-t border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800">
              {group.title} <span className="font-medium text-slate-500">({group.rows.length})</span>
            </p>
            <ul className="divide-y divide-slate-100">
              {group.rows.map((candidate) => (
                <CandidateCard key={candidate.id} candidate={candidate} isSelected={openId === candidate.id} onOpen={() => setOpenId(candidate.id)} />
              ))}
            </ul>
          </Fragment>
        ))}
      </div>

      {rows.length > 0 && <Legend />}

      {open && (
        <CandidateDrawer
          key={open.id}
          candidate={open}
          onClose={() => setOpenId(null)}
          onPrevious={openIndex > 0 ? () => setOpenId(rows[openIndex - 1].id) : null}
          onNext={openIndex !== -1 && openIndex < rows.length - 1 ? () => setOpenId(rows[openIndex + 1].id) : null}
          onAsk={() => { setOpenId(null); onAsk(open.id); }}
        />
      )}
    </section>
  );
}
