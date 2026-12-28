import { ChevronLeft, ChevronRight, Loader2, RefreshCw } from "lucide-react";
import { btnOutline } from "../Section/sectionShared";
import { inputClass } from "./moneyFeaturesShared";
import { statusNote } from "./walletLabels";

/** Dropdown that switches a card between lists: `options` are [key, label]. */
export function ViewSwitch({ options, value, onChange }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label="Show"
      title="Choose what to show"
      className={`${inputClass} font-semibold`}
    >
      {options.map(([key, label]) => (
        <option key={key} value={key}>
          {label}
        </option>
      ))}
    </select>
  );
}

export function RefreshButton({ onClick, loading }) {
  return (
    <button type="button" onClick={onClick} disabled={loading} className={btnOutline}>
      <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden />
      Refresh
    </button>
  );
}

/** One full-width table row that says why there are no rows. */
export function TableMessage({ colSpan, loading, error, empty }) {
  return (
    <tr>
      <td colSpan={colSpan} className={`py-12 text-center ${error ? "text-danger" : "text-stone-500"}`}>
        {loading ? (
          <span className="inline-flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-brand-600" aria-hidden />
            Loading…
          </span>
        ) : (
          error || empty
        )}
      </td>
    </tr>
  );
}

export function ListFoot({ list, limit, onLimit, onPage, loading, noun }) {
  const { page, totalPages, total, items } = list;
  const first = (page - 1) * limit + 1;
  return (
    <div className="list-foot flex flex-wrap items-center justify-between gap-2">
      <p className="text-[12px] text-stone-500">
        {items.length ? (
          <>
            Showing{" "}
            <span className="font-semibold text-stone-900">
              {first}–{first + items.length - 1}
            </span>{" "}
            of <span className="font-semibold text-stone-900">{Number(total).toLocaleString("en-IN")}</span> {noun}
          </>
        ) : null}
      </p>
      <div className="flex items-center gap-2">
        <select
          value={limit}
          onChange={(e) => onLimit(Number(e.target.value))}
          className={`${inputClass} w-[108px]`}
          title="Rows per page"
          aria-label="Rows per page"
        >
          <option value={10}>10 / page</option>
          <option value={20}>20 / page</option>
          <option value={50}>50 / page</option>
        </select>
        <button type="button" disabled={loading || page <= 1} onClick={() => onPage(page - 1)} className={btnOutline}>
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden /> Prev
        </button>
        <button type="button" disabled={loading || page >= totalPages} onClick={() => onPage(page + 1)} className={btnOutline}>
          Next <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>
    </div>
  );
}

/** "+₹500" in green or "−₹500" in red; grey when the entry never went through. */
export function Change({ isIn, text, status }) {
  const note = statusNote(status);
  const color = note ? "text-stone-400" : isIn ? "text-success" : "text-danger";
  return (
    <span className={`font-semibold whitespace-nowrap tabular-nums ${color}`}>
      {isIn ? "+" : "−"}
      {text}
      {note ? <span className="ml-1.5 font-normal text-warning">{note}</span> : null}
    </span>
  );
}
