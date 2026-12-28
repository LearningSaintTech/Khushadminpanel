import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Download } from "lucide-react";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { PageBar, Thumb } from "../../../../shared/ui/ListBar";
import { Panel, PanelButton, Tone } from "./analyticsParts";
import { FEW, STOCK_STATES, showCell } from "./analyticsPages";
import { saveCsv } from "./analyticsFormat";

const SHORT = 8;

function Change({ value }) {
  if (value === null) return <span className="text-stone-500">new</span>;
  const up = value >= 0;
  const Arrow = up ? ArrowUp : ArrowDown;
  return (
    <span className={`relative inline-flex items-center gap-0.5 font-medium ${up ? "text-success" : "text-danger"}`}>
      <Arrow size={12} aria-hidden /> <span className="sr-only">{up ? "up" : "down"}</span>{Math.min(999, Math.abs(value)).toFixed(0)}%
    </span>
  );
}

/** One sortable table. The `bar` column has a thin bar behind it, so sizes can be compared at a glance. */
export function AnalyticsTable({ table, rows, totals, fileName, state, onState }) {
  const [sort, setSort] = useState({ key: table.sort, down: true });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  // Columns that show a share need the sum of the whole table, or of all sales when only the top rows are here.
  const columns = useMemo(() => {
    const known = {};
    const sums = (name) => (known[name] ??= table.ofAll ? totals[name] || 0 : rows.reduce((sum, row) => sum + (row[name] || 0), 0));
    return table.columns.map((c) => ({ ...c, read: (row) => c.read(row, sums) }));
  }, [table, rows, totals]);

  const shown = useMemo(() => {
    const words = search.trim().toLowerCase();
    const list = rows.filter((row) => (!table.only || table.only(row)) && (!state || row.state === state) && (!words || columns.some((c) => c.text && String(c.read(row) ?? "").toLowerCase().includes(words)) || String(row.code || "").toLowerCase().includes(words)));
    const column = columns.find((c) => c.key === sort.key);
    if (!column) return list; // the server's own order
    const value = column.sortBy || column.read;
    return [...list].sort((a, b) => {
      const [x, y] = [value(a), value(b)];
      if (x === null || x === undefined) return 1;
      if (y === null || y === undefined) return -1;
      const order = typeof x === "string" ? x.localeCompare(y) : x - y;
      return sort.down ? -order : order;
    });
  }, [rows, columns, table, sort, search, state]);

  // The file has the product code in its own column, and says which numbers are percentages.
  const fileColumns = columns.flatMap((c) => [
    { label: c.kind === "percent" || c.kind === "change" ? `${c.label} %` : c.label, read: c.read },
    ...(c.image ? [{ label: "Code", read: c.sub }] : []),
  ]);
  const size = table.search ? 20 : SHORT;
  const pages = Math.max(1, Math.ceil(shown.length / size));
  const now = Math.min(page, pages);
  const visible = shown.slice((now - 1) * size, now * size);
  const barColumn = columns.find((c) => c.bar);
  const most = barColumn ? Math.max(...rows.map((r) => barColumn.read(r) || 0), 0) : 0;

  return (
    <Panel
      title={table.title}
      wide={table.wide}
      actions={
        <>
          {table.search ? (
            <input
              type="search"
              value={search}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
              placeholder="Search products"
              aria-label={`Search ${table.title}`}
              className="h-7 w-44 rounded-lg border border-line px-2 text-[12px] outline-none focus:border-brand-500"
            />
          ) : null}
          {table.states ? (
            <select
              value={state}
              onChange={(event) => { onState(event.target.value); setPage(1); }}
              aria-label="Show"
              className="h-7 rounded-lg border border-line bg-white px-2 text-[12px] outline-none focus:border-brand-500"
            >
              <option value="">All products</option>
              {Object.entries(STOCK_STATES).map(([id, s]) => <option key={id} value={id}>{s.label}</option>)}
            </select>
          ) : null}
          <PanelButton icon={Download} label={`Download ${table.title} for Excel`} disabled={!shown.length} onClick={() => saveCsv(fileName, fileColumns, shown)} />
        </>
      }
    >
      <div className={tableScrollShell}>
        <table className="w-full text-[12px]" style={{ minWidth: Math.max(340, columns.length * (table.wide ? 105 : 90)) }}>
          <thead className={tableHeadClass}>
            <tr>
              {columns.map((c) => {
                const on = sort.key === c.key;
                const Arrow = sort.down ? ArrowDown : ArrowUp;
                return (
                  <th key={c.key} className={`${thClass} ${c.text ? "" : "text-right"}`} aria-sort={on ? (sort.down ? "descending" : "ascending") : undefined}>
                    <button type="button" className="inline-flex items-center gap-1 font-semibold whitespace-nowrap hover:text-brand-700" onClick={() => { setSort({ key: c.key, down: on ? !sort.down : !c.text }); setPage(1); }}>
                      {c.label}{on ? <Arrow size={12} aria-hidden /> : null}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {visible.map((row) => (
              <tr key={row.k}>
                {columns.map((c) => {
                  const value = c.read(row);
                  if (c.image) {
                    return (
                      <td key={c.key}>
                        <div className="flex min-w-40 items-center gap-2">
                          <Thumb src={row.image} name={value} />
                          <span className="min-w-0"><span className="line-clamp-1 font-medium text-stone-900">{value || "—"}</span>{c.sub(row) ? <span className="block text-[12px] text-stone-500">{c.sub(row)}</span> : null}</span>
                        </div>
                      </td>
                    );
                  }
                  if (c.state) return <td key={c.key}><Tone tone={STOCK_STATES[row.state].tone}>{value}</Tone></td>;
                  if (c.text) return <td key={c.key} className="max-w-56 truncate text-stone-900" title={value || undefined}>{value || "—"}</td>;
                  if (c.kind === "change") return <td key={c.key} className="text-right tabular-nums"><Change value={value} /></td>;
                  return (
                    <td key={c.key} className="text-right text-stone-700 tabular-nums">
                      {c.whole && value !== null && c.whole(row) < FEW ? <span className="text-stone-500" title="Too few to say much">{showCell(c, value)} of {c.whole(row)}</span> : showCell(c, value)}
                      {c.bar ? (
                        <span className="mt-0.5 ml-auto block h-1 w-full max-w-28 rounded-full bg-brand-100" aria-hidden>
                          <span className="block h-1 rounded-full bg-brand-500" style={{ width: `${most ? Math.max(1, (100 * (value || 0)) / most) : 0}%` }} />
                        </span>
                      ) : null}
                    </td>
                  );
                })}
              </tr>
            ))}
            {visible.length ? null : (
              <tr><td colSpan={columns.length} className="px-3 py-8 text-center text-stone-500">{search || state ? "Nothing matches." : table.empty || "Nothing in these days."}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {pages > 1 ? <div className="border-t border-line px-3 py-1.5"><PageBar page={now} limit={size} total={shown.length} onPage={setPage} /></div> : null}
    </Panel>
  );
}
