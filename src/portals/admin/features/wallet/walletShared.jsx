
export const inputClass =
  "shrink-0 rounded-lg border border-border bg-white px-2.5 py-1.5 text-[12px] text-stone-900 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:cursor-not-allowed disabled:opacity-50";

export function StatCard({ label, value, sub, accent = "default" }) {
  const border =
    accent === "brand"
      ? "border-brand-200 bg-brand-50/50"
      : accent === "amber"
        ? "border-amber-200 bg-amber-50/50"
        : accent === "violet"
          ? "border-violet-200 bg-violet-50/50"
          : accent === "success"
            ? "border-success/30 bg-success-bg/50"
            : "border-border bg-white";
  return (
    <div className={`h-full rounded-xl border p-2.5 shadow-sm ${border}`}>
      <p className="text-[12px] font-semibold uppercase tracking-wide text-stone-500">
        {label}
      </p>
      <p className="mt-0.5 text-base font-bold text-stone-900">{value}</p>
      {sub ? <p className="mt-0.5 text-[12px] text-stone-500">{sub}</p> : null}
    </div>
  );
}

