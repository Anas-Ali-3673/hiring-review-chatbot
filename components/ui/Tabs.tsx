import { Icon, type IconName } from "./Icon";

export interface TabItem<Id extends string> {
  id: Id;
  label: string;
  icon: IconName;
  count?: number;
}

interface Props<Id extends string> {
  items: TabItem<Id>[];
  active: Id;
  onChange: (id: Id) => void;
}

export function Tabs<Id extends string>({ items, active, onChange }: Props<Id>) {
  return (
    <div role="tablist" aria-label="Workspace sections" className="flex gap-1 overflow-x-auto border-b border-slate-200">
      {items.map((item) => {
        const isActive = item.id === active;
        return (
          <button
            key={item.id}
            role="tab"
            type="button"
            id={`tab-${item.id}`}
            aria-selected={isActive}
            aria-controls={`panel-${item.id}`}
            onClick={() => onChange(item.id)}
            className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${isActive ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900"}`}
          >
            <Icon name={item.icon} />
            {item.label}
            {item.count !== undefined && (
              <span className={`rounded-full px-1.5 py-0.5 text-xs tabular-nums ${isActive ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-600"}`}>{item.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
