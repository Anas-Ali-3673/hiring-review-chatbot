import { Icon } from "../ui/Icon";
import type { Candidate } from "../types";
import { FILTERS, type FilterId } from "./filters";

interface Props {
  ranking: Candidate[];
  filterId: FilterId;
  search: string;
  shown: number;
  onFilter: (id: FilterId) => void;
  onSearch: (text: string) => void;
}

export function RankingToolbar({ ranking, filterId, search, shown, onFilter, onSearch }: Props) {
  return (
    <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center">
      <div className="relative lg:w-72">
        <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          placeholder="Search by name or file"
          aria-label="Search candidates"
          className="h-9 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm placeholder:text-slate-400"
        />
      </div>
      <div className="flex gap-1.5 overflow-x-auto" role="group" aria-label="Filter candidates">
        {FILTERS.map((filter) => {
          const isActive = filter.id === filterId;
          return (
            <button
              key={filter.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onFilter(filter.id)}
              className={`flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors ${isActive ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
            >
              {filter.label}
              <span className={`tabular-nums ${isActive ? "text-slate-300" : "text-slate-500"}`}>{ranking.filter(filter.test).length}</span>
            </button>
          );
        })}
      </div>
      <p className="text-xs text-slate-500 lg:ml-auto" aria-live="polite">
        Showing {shown} of {ranking.length}
      </p>
    </div>
  );
}
