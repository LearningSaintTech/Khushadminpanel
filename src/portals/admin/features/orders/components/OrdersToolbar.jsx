import { useEffect, useRef, useState } from "react";
import { Columns3, Download, Loader2 } from "lucide-react";
import { FilterMenu } from "../../../../../shared/ui/FilterMenu.jsx";
import { Field, Input, Select } from "../../../../../shared/ui/ui.jsx";

const barButton =
  "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-colors disabled:opacity-60";
const barButtonTone = (open) =>
  open ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line bg-paper text-ink-soft hover:border-line-strong";
const menuBox = "absolute top-full right-0 z-40 mt-1.5 max-w-[calc(100vw-1.5rem)] rounded-xl border border-line bg-paper shadow-xl";

/** Open state of a small menu; a click outside or Escape closes it. */
function useMenu() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      rootRef.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open]);
  return { open, setOpen, rootRef };
}

/** `groups`: ready-made stages (All, To pack…). `single`: the statuses one by one. */
export function StatusSelect({ groups, single = [], value, onChange }) {
  return (
    <Select
      aria-label="Status"
      className="w-full sm:w-40"
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value)}
    >
      {groups.map((option) => (
        <option key={option.key} value={option.key}>
          {option.label}
        </option>
      ))}
      {single.length ? (
        <optgroup label="One status">
          {single.map((option) => (
            <option key={option.key} value={option.key}>
              {option.label}
            </option>
          ))}
        </optgroup>
      ) : null}
    </Select>
  );
}

/** Dates, payment, city, courier and the rest. `fields` says which ones this list can use. */
export function OrdersFilterMenu({ count, applied, cleared, fields, options, courierHint, onApply }) {
  const [draft, setDraft] = useState(applied);
  const bind = (key) => ({
    id: `orders-filter-${key}`,
    value: draft[key] ?? "",
    onChange: (event) => setDraft((prev) => ({ ...prev, [key]: event.target.value })),
  });
  const pick = (key, label, extra = {}) =>
    fields.includes(key) ? (
      <Field label={label} htmlFor={`orders-filter-${key}`} {...extra}>
        <Select {...bind(key)}>
          {options[key].map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </Field>
    ) : null;

  return (
    <FilterMenu
      // On a phone the box lines up with the whole bar, not with this button.
      className="sm:relative"
      count={count}
      onOpen={() => setDraft(applied)}
      onApply={() => onApply(draft)}
      onReset={() => onApply(cleared)}
    >
      <Field label="From date" htmlFor="orders-filter-from">
        <Input type="date" max={draft.to || undefined} {...bind("from")} />
      </Field>
      <Field label="To date" htmlFor="orders-filter-to">
        <Input type="date" min={draft.from || undefined} {...bind("to")} />
      </Field>
      {pick("payment", "Payment")}
      <Field label="City" htmlFor="orders-filter-city">
        <Input placeholder="e.g. Mumbai" {...bind("city")} />
      </Field>
      {pick("courier", "Courier", { hint: courierHint, className: courierHint ? "col-span-2" : "" })}
      {pick("delivery", "Delivery")}
      {pick("mixed", "Item statuses")}
      {pick("sort", "Sort")}
    </FilterMenu>
  );
}

/** One Download button for both manufacturing sheets: the ticked rows, or the whole page when none are ticked. */
export function DownloadMenu({ selected, count, noun, busy, onPdf, onExcel }) {
  const { open, setOpen, rootRef } = useMenu();
  const choose = (action) => () => {
    setOpen(false);
    action();
  };
  const row = "block w-full rounded-lg px-3 py-2 text-left text-[13px] font-medium text-ink hover:bg-sunken disabled:text-subtle disabled:hover:bg-transparent";
  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={busy}
        onClick={() => setOpen(!open)}
        className={`${barButton} ${barButtonTone(open)}`}
      >
        {busy ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Download size={15} aria-hidden />}
        Download
      </button>
      {open ? (
        <div role="menu" aria-label="Download" className={`${menuBox} w-60 p-1.5`}>
          <button type="button" role="menuitem" className={row} disabled={!count} onClick={choose(onPdf)}>
            Manufacturing PDF
          </button>
          <button type="button" role="menuitem" className={row} disabled={!count} onClick={choose(onExcel)}>
            Manufacturing Excel
          </button>
          <p className="mt-1 border-t border-line px-3 pt-2 pb-1 text-[12px] text-muted">
            {!count
              ? "Nothing in the list to download."
              : selected
                ? `For the ${selected} ticked ${noun}${selected === 1 ? "" : "s"}.`
                : `For all ${count} ${noun}s on this page. Tick some to download only those.`}
          </p>
        </div>
      ) : null}
    </div>
  );
}

/** Two or more choices side by side inside the view menu. `options`: { value, label }. */
function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-lg border border-line bg-sunken p-0.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`flex-1 rounded-md px-2 py-1 text-[13px] font-medium ${
            option.value === value ? "bg-paper text-brand-700 shadow-sm" : "text-ink-soft hover:text-ink"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** How the list looks: by order or by item, and which columns. `choices` are the switches on top. */
export function ViewMenu({ choices, columns, visibleKeys, onToggle, onReset }) {
  const { open, setOpen, rootRef } = useMenu();
  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="View and columns"
        title="View and columns"
        onClick={() => setOpen(!open)}
        className={`${barButton} w-8 justify-center px-0! ${barButtonTone(open)}`}
      >
        <Columns3 size={15} className="shrink-0" aria-hidden />
      </button>
      {open ? (
        <div role="dialog" aria-label="View and columns" className={`${menuBox} flex max-h-[min(70vh,30rem)] w-64 flex-col`}>
          {choices.length ? (
            <div className="space-y-2 border-b border-line p-3">
              {choices.map((choice) => (
                <Choice key={choice.label} {...choice} />
              ))}
            </div>
          ) : null}
          {columns ? (
            <>
              <div className="flex items-center justify-between px-4 pt-3 pb-1">
                <p className="text-[13px] font-semibold text-ink">Columns</p>
                <button type="button" onClick={onReset} className="text-[12px] font-medium text-brand-700 hover:underline">
                  Reset
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
                {columns
                  .filter((column) => !column.alwaysVisible)
                  .map((column) => (
                    <label
                      key={column.key}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-[13px] text-ink hover:bg-sunken"
                    >
                      <input
                        type="checkbox"
                        checked={visibleKeys.includes(column.key)}
                        onChange={() => onToggle(column.key)}
                        className="accent-brand-600"
                      />
                      {column.label}
                    </label>
                  ))}
              </div>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
