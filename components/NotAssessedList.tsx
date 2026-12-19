import type { ReviewState } from "./types";

export function NotAssessedList({ items }: { items: ReviewState["notAssessed"] }) {
  if (items.length === 0) return null;
  return (
    <section className="rounded-lg border border-amber-200 bg-amber-50 p-5">
      <h2 className="text-base font-semibold">Files not assessed ({items.length})</h2>
      <p className="mt-1 text-sm text-slate-700">These files have no score. They are not ranked and are not counted as zero. A person should look at each one.</p>
      <ul className="mt-3 divide-y divide-amber-200 text-sm">
        {items.map((item) => (
          <li key={item.id} className="flex flex-col gap-0.5 py-2 sm:flex-row sm:gap-4">
            <span className="font-medium sm:w-72 sm:shrink-0">{item.fileName}</span>
            <span className="text-slate-700">
              <span className="font-medium capitalize">{item.kind}.</span> {item.reason}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
