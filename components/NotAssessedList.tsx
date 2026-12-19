import { Pill, type Tone } from "./badges";
import { Icon } from "./ui/Icon";
import type { ReviewState } from "./types";

type Item = ReviewState["notAssessed"][number];

const KIND: Record<Item["kind"], { label: string; tone: Tone }> = {
  unreadable: { label: "Unreadable", tone: "warn" },
  "duplicate file": { label: "Duplicate file", tone: "muted" },
  "analysis failed": { label: "Analysis failed", tone: "bad" },
  "waiting for analysis": { label: "Waiting", tone: "brand" },
};

export function NotAssessedList({ items }: { items: Item[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
        <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <Icon name="checkCircle" className="size-5" />
        </span>
        <p className="mt-3 text-sm font-semibold">Every file was assessed</p>
        <p className="mt-1 text-sm text-slate-500">Files that cannot be read or analysed will be listed here with the reason.</p>
      </div>
    );
  }
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="flex gap-3 border-b border-amber-200 bg-amber-50 px-5 py-3.5">
        <Icon name="info" className="mt-0.5 size-4 text-amber-700" />
        <p className="text-sm text-amber-950">
          <span className="font-semibold">These files have no score.</span> They are not ranked and are not counted as zero. A person should look at each one.
        </p>
      </div>
      <ul className="divide-y divide-slate-100">
        {items.map((item) => (
          <li key={item.id} className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-start sm:gap-4">
            <div className="flex min-w-0 items-center gap-2.5 sm:w-80 sm:shrink-0">
              <Icon name="file" className="size-4 text-slate-400" />
              <span className="truncate text-sm font-medium" title={item.fileName}>{item.fileName}</span>
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-3">
              <Pill tone={KIND[item.kind].tone}>{KIND[item.kind].label}</Pill>
              <p className="text-sm text-slate-600">{item.reason}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
