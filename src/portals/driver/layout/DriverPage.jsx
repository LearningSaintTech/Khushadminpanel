import { ArrowLeft } from "lucide-react";

/** A driver page: its name on top, then its boxes. `tabs`: { id, label, count }. */
export function DriverPage({ title, detail, onBack, action, tabs, tab, onTab, children }) {
  return (
    <div className="space-y-2.5 px-3 pt-3 pb-4">
      <div className="flex min-h-8 items-center gap-2">
        {onBack ? (
          <button type="button" onClick={onBack} aria-label="Back" className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-paper text-ink">
            <ArrowLeft size={16} aria-hidden />
          </button>
        ) : null}
        <h1 className="mr-auto min-w-0 truncate text-lg font-semibold text-ink">
          {title}
          {detail ? <span className="ml-2 text-[13px] font-normal text-muted">{detail}</span> : null}
        </h1>
        {action}
      </div>
      {tabs ? (
        <div role="tablist" className="flex border-b border-line">
          {tabs.map(({ id, label, count }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => onTab(id)}
              className={`-mb-px flex-1 border-b-2 py-2.5 text-[13px] font-semibold ${tab === id ? "border-brand-600 text-ink" : "border-transparent text-muted"}`}
            >
              {label}
              {count ? <span className="ml-1.5 rounded-full bg-brand-600 px-1.5 py-px text-[12px] text-white tabular-nums">{count > 99 ? "99+" : count}</span> : null}
            </button>
          ))}
        </div>
      ) : null}
      {children}
    </div>
  );
}

/** Big buttons, easy to press on a phone. */
export const bigButton =
  "flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-60";
export const bigButtonLight =
  "flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-line-strong bg-paper px-4 text-sm font-semibold text-ink transition-colors hover:bg-sunken disabled:opacity-60";
