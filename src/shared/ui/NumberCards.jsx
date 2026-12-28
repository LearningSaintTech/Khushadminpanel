/** A row of same-size number boxes. `items`: { label, value, note, onClick }. */
export function NumberCards({ items, loading = false }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]">
      {items.map(({ label, value, note, onClick }) => {
        const Box = onClick ? "button" : "div";
        return (
          <Box
            key={label}
            {...(onClick ? { type: "button", onClick } : {})}
            className={`rounded-xl border border-line bg-paper px-3 py-2.5 text-left shadow-card ${onClick ? "transition-colors hover:border-brand-300 hover:bg-brand-50" : ""}`}
          >
            <p className="truncate text-[12px] font-medium text-muted">{label}</p>
            <p className="mt-0.5 text-xl font-semibold text-ink tabular-nums">{loading ? "…" : value}</p>
            {note ? <p className="mt-0.5 truncate text-[12px] text-muted">{note}</p> : null}
          </Box>
        );
      })}
    </div>
  );
}

/** A titled white box. `action` sits at the right end of the title. */
export function Card({ title, action, children }) {
  return (
    <section className="rounded-xl border border-line bg-paper p-3 shadow-card">
      <div className="box-head flex min-h-7 items-center justify-between gap-2">
        <h2 className="text-[13px] font-semibold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
