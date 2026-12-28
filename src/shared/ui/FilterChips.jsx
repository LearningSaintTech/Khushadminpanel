import { cx } from "./cx";

/** One-tap filters: `options` are { key, label, count? }; one is active at a time. */
export function FilterChips({ options, value, onChange, label = "Quick filters", className = "" }) {
  return (
    <div role="group" aria-label={label} className={cx("scrollbar-hide flex min-w-0 gap-1 overflow-x-auto", className)}>
      {options.map((option) => {
        const active = option.key === value;
        return (
          <button
            key={option.key}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.key)}
            className={cx(
              "shrink-0 rounded-full border px-2.5 py-1 text-[12px] font-medium whitespace-nowrap transition-colors",
              active ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line bg-paper text-ink-soft hover:border-line-strong",
            )}
          >
            {option.label}
            {option.count != null ? <span className="ml-1 text-muted tabular-nums">{option.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
