import { useEffect, useRef, useState } from "react";
import { Download, Loader2, X } from "lucide-react";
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

/** Search box over the ordered items, each with its picture; several can be ticked. `value` is a comma list of item ids, "" for all items. */
function ItemField({ items, loading, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ids = value ? value.split(",") : [];
  const picked = ids.map((id) => items.find((item) => item.id === id) || { id, name: id });
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const found = items.filter((item) => {
    const text = `${item.name} ${item.code}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
  const toggle = (id) => onChange((ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]).join(","));
  const close = () => {
    setQuery("");
    setOpen(false);
  };
  const picture = (item) =>
    item.image ? (
      <img src={item.image} alt="" loading="lazy" className="h-9 w-8 shrink-0 rounded border border-line object-cover" />
    ) : (
      <span className="h-9 w-8 shrink-0 rounded border border-dashed border-line bg-sunken" />
    );

  return (
    <>
      <Field label="Item" htmlFor="orders-filter-item" className="col-span-2">
        <div className="relative">
          <Input
            id="orders-filter-item"
            role="combobox"
            aria-expanded={open}
            aria-controls="orders-filter-item-list"
            autoComplete="off"
            className="pr-8!"
            placeholder={ids.length ? "Add another item" : "All items: type a name or code"}
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || !open) return;
              event.preventDefault();
              if (!words.length || !found.length) return;
              if (!ids.includes(found[0].id)) toggle(found[0].id);
              setQuery("");
            }}
          />
          {open ? (
            <button
              type="button"
              aria-label="Close the item list"
              onClick={close}
              className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded p-1 text-muted hover:text-ink"
            >
              <X size={14} aria-hidden />
            </button>
          ) : null}
        </div>
      </Field>
      {picked.length ? (
        <div className="col-span-full flex flex-wrap items-center gap-1.5">
          {picked.map((item) => (
            <span key={item.id} className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-line bg-sunken py-1 pr-1 pl-1.5">
              {item.image ? <img src={item.image} alt="" className="h-6 w-5 shrink-0 rounded-sm object-cover" /> : null}
              <span className="truncate text-[13px] text-ink">{item.name}</span>
              <button
                type="button"
                aria-label={`Remove ${item.name}`}
                onClick={() => toggle(item.id)}
                className="rounded p-0.5 text-muted hover:text-ink"
              >
                <X size={13} aria-hidden />
              </button>
            </span>
          ))}
          {picked.length > 1 ? (
            <button type="button" onClick={() => onChange("")} className="px-1 text-[12px] font-medium text-brand-700 hover:underline">
              Clear items
            </button>
          ) : null}
        </div>
      ) : null}
      {open ? (
        <div
          id="orders-filter-item-list"
          role="listbox"
          aria-multiselectable="true"
          aria-label="Items"
          className="col-span-full max-h-60 overflow-y-auto rounded-lg border border-line p-1"
        >
          {found.map((item) => (
            <button
              key={item.id}
              type="button"
              role="option"
              aria-selected={ids.includes(item.id)}
              onClick={() => toggle(item.id)}
              className={`flex w-full items-center gap-2.5 rounded-md px-2 py-1 text-left hover:bg-sunken ${ids.includes(item.id) ? "bg-sunken" : ""}`}
            >
              <input type="checkbox" readOnly tabIndex={-1} aria-hidden checked={ids.includes(item.id)} className="pointer-events-none shrink-0 accent-brand-600" />
              {picture(item)}
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-medium text-ink">{item.name}</span>
                <span className="block truncate text-[12px] text-muted">{item.code}</span>
              </span>
            </button>
          ))}
          {found.length ? null : (
            <p className="px-2 py-3 text-[13px] text-muted">{loading ? "Loading items…" : "No item with that name or code."}</p>
          )}
        </div>
      ) : null}
    </>
  );
}

/** Two or more choices side by side. `options`: { value, label }. */
function Choice({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex w-52 rounded-lg border border-line bg-sunken p-0.5">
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

/** How the list looks: by order or by item, table or cards, and which columns. These act at once. */
function ViewSettings({ choices, columns, visibleKeys, onToggle, onReset }) {
  return (
    <div className="space-y-4 border-t border-line p-4 sm:px-6 sm:py-5">
      {choices.length ? (
        <div className="flex flex-wrap gap-2">
          {choices.map((choice) => (
            <Choice key={choice.label} {...choice} />
          ))}
        </div>
      ) : null}
      {columns ? (
        <fieldset>
          <div className="mb-1 flex items-center justify-between">
            <legend className="float-left text-[13px] font-semibold text-ink">Columns</legend>
            <button type="button" onClick={onReset} className="text-[12px] font-medium text-brand-700 hover:underline">
              Reset columns
            </button>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 md:grid-cols-4">
            {columns
              .filter((column) => !column.alwaysVisible)
              .map((column) => (
                <label key={column.key} className="flex cursor-pointer items-center gap-2 rounded-md py-1 text-[13px] text-ink">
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
        </fieldset>
      ) : null}
    </div>
  );
}

/**
 * Everything that narrows or lays out the list, behind the one Filters button.
 * `fields` says which filters this list can use; `items` feeds the Item box; `view` is the layout part.
 */
export function OrdersFilterMenu({ count, applied, cleared, fields, options, items, itemsLoading, courierHint, view, onOpen, onApply }) {
  const [draft, setDraft] = useState(applied);
  const set = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }));
  const bind = (key) => ({
    id: `orders-filter-${key}`,
    value: draft[key] ?? "",
    onChange: (event) => set(key, event.target.value),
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
      centered
      count={count}
      onOpen={() => {
        setDraft(applied);
        onOpen?.();
      }}
      onApply={() => onApply(draft)}
      onReset={() => onApply(cleared)}
      extra={<ViewSettings {...view} />}
    >
      {pick("status", "Status")}
      {pick("size", "Size")}
      <ItemField items={items} loading={itemsLoading} value={draft.item} onChange={(ids) => set("item", ids)} />
      {pick("payment", "Payment")}
      {pick("courier", "Courier", { hint: courierHint })}
      <Field label="From date" htmlFor="orders-filter-from">
        <Input type="date" max={draft.to || undefined} {...bind("from")} />
      </Field>
      <Field label="To date" htmlFor="orders-filter-to">
        <Input type="date" min={draft.from || undefined} {...bind("to")} />
      </Field>
      <Field label="City" htmlFor="orders-filter-city">
        <Input placeholder="e.g. Mumbai" {...bind("city")} />
      </Field>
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
