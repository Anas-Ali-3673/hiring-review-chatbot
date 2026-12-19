import { Icon, type IconName } from "./ui/Icon";
import type { ReviewState } from "./types";

interface Stat {
  label: string;
  value: number;
  hint: string;
  icon: IconName;
  tone: string;
}

interface Props {
  state: ReviewState;
  isBusy: boolean;
  onAnalyse: () => void;
}

function StatCard({ stat, children }: { stat: Stat; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs last:col-span-2 sm:p-4 md:last:col-span-1">
      <div className="flex items-center justify-between gap-2">
        <dt className="text-[13px] font-medium text-slate-600">{stat.label}</dt>
        <span className={`flex size-7 items-center justify-center rounded-lg ${stat.tone}`}>
          <Icon name={stat.icon} className="size-3.5" />
        </span>
      </div>
      <dd className="mt-0.5 text-2xl font-semibold tabular-nums tracking-tight sm:mt-1">{stat.value}</dd>
      <p className="mt-0.5 hidden text-xs text-slate-500 sm:block">{stat.hint}</p>
      {children}
    </div>
  );
}

export function Overview({ state, isBusy, onAnalyse }: Props) {
  const { counts, ranking } = state;
  const queued = counts.waiting + counts.failed;
  const stats: Stat[] = [
    { label: "Resumes uploaded", value: counts.uploaded, hint: "Files in this batch", icon: "file", tone: "bg-slate-100 text-slate-600" },
    { label: "Scored and ranked", value: counts.scored, hint: "Points calculated by code", icon: "checkCircle", tone: "bg-emerald-50 text-emerald-700" },
    { label: "Meet both gates", value: ranking.filter((row) => row.meetsBothGates).length, hint: "Accounting degree and advanced Excel", icon: "shield", tone: "bg-indigo-50 text-indigo-700" },
    { label: "Not assessed", value: counts.unreadable + counts.duplicates, hint: "Unreadable or duplicate. Never scored as zero", icon: "alert", tone: "bg-amber-50 text-amber-700" },
  ];
  const queue: Stat = { label: "Waiting for analysis", value: queued, hint: queued === 0 ? "Every readable resume is analysed" : "Not analysed yet, or the AI call failed", icon: "clock", tone: "bg-sky-50 text-sky-700" };

  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      {stats.map((stat) => (
        <StatCard key={stat.label} stat={stat} />
      ))}
      <StatCard stat={queue}>
        {queued > 0 && !isBusy && (
          <button type="button" onClick={onAnalyse} className="mt-2 text-xs font-semibold text-indigo-700 hover:text-indigo-500">
            Analyse {queued} now →
          </button>
        )}
      </StatCard>
    </dl>
  );
}
