import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Image as ImageIcon, Loader2, Pencil, Plus, Power, Search, Trash2 } from "lucide-react";
import { btnIconDelete, btnIconEdit, btnOutline } from "../components/Section/sectionShared";
import { ActiveFilters, FilterMenu } from "./FilterMenu";
import { Field, Input, Modal, Select } from "./ui";

/** `live` searches while typing; without it the search runs on Enter. */
function SearchBox({ value = "", placeholder, onSearch, live = false }) {
  const [text, setText] = useState(value);
  const [applied, setApplied] = useState(value);
  if (applied !== value) {
    // The search was changed from outside, for example by "Clear all".
    setApplied(value);
    if (text.trim() !== value) setText(value);
  }
  const searchRef = useRef(onSearch);
  useEffect(() => {
    searchRef.current = onSearch;
  });
  useEffect(() => {
    if (!live || text.trim() === value) return undefined;
    const timer = setTimeout(() => searchRef.current(text.trim()), 400);
    return () => clearTimeout(timer);
  }, [live, text, value]);

  return (
    <form
      role="search"
      className="relative min-w-40 flex-1 sm:w-72 sm:flex-none"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(text.trim());
      }}
    >
      <Search size={14} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted" aria-hidden />
      <input
        type="search"
        value={text}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(event) => {
          setText(event.target.value);
          if (!event.target.value && value) onSearch("");
        }}
        className="h-8 w-full rounded-lg border border-line pr-2 pl-8 text-[13px] text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
      />
    </form>
  );
}

const optionsOf = (field, values) => (typeof field.options === "function" ? field.options(values) : field.options) || [];

function filterText(field, values) {
  if (field.chip) return field.chip;
  const option = optionsOf(field, values).find((o) => o.id === field.value);
  return `${field.label}: ${option?.label || field.value}`;
}

/**
 * The top of a list: its name, a search box and one Filters button.
 * `fields`: { key, label, value, type: "select" | "date" | "text" | "number", options, none, wide, chip, clears }.
 * `none` is the value that means "not filtered"; `type: "link"` has only a chip, for filters set by a link.
 * `lead` is a control right after the name, for a choice the whole list depends on.
 * `options` may be a function of the values chosen so far; `clears` names a field to empty when this one changes.
 */
export function ListBar({ title, lead, search, fields = [], onApply, children }) {
  const [draft, setDraft] = useState({});
  const applied = Object.fromEntries(fields.map((f) => [f.key, f.value || ""]));
  const cleared = Object.fromEntries(fields.map((f) => [f.key, f.none || ""]));
  const inUse = fields.filter((f) => (f.value || "") !== (f.none || ""));

  return (
    <>
      <div className="list-bar flex flex-wrap items-center gap-2">
        <h1 className={lead ? "" : "mr-auto"}>{title}</h1>
        {lead ? <div className="mr-auto w-full sm:w-auto">{lead}</div> : null}
        <div className="list-actions flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
          {search ? <SearchBox {...search} /> : null}
          {fields.length ? (
            <FilterMenu
              count={inUse.length}
              onOpen={() => setDraft(applied)}
              onApply={() => onApply(draft)}
              onReset={() => onApply(cleared)}
            >
              {fields.filter((f) => f.type !== "link").map((f) => {
                const id = `filter-${f.key}`;
                const props = {
                  id,
                  value: draft[f.key] ?? "",
                  onChange: (event) => {
                    const { value } = event.target;
                    setDraft((prev) => ({ ...prev, [f.key]: value, ...(f.clears ? { [f.clears]: cleared[f.clears] } : {}) }));
                  },
                };
                return (
                  <Field key={f.key} label={f.label} htmlFor={id} className={f.wide ? "col-span-2" : ""}>
                    {f.type === "select" ? (
                      <Select {...props}>
                        {optionsOf(f, draft).map((o) => <option key={o.id || "none"} value={o.id}>{o.label}</option>)}
                      </Select>
                    ) : (
                      <Input {...props} type={f.type || "text"} min={f.min} placeholder={f.placeholder} />
                    )}
                  </Field>
                );
              })}
            </FilterMenu>
          ) : null}
          {children}
        </div>
      </div>
      {inUse.length ? (
        <div className="list-bar flex items-center">
          <ActiveFilters
            items={inUse.map((f) => ({ key: f.key, label: filterText(f, applied) }))}
            onRemove={(key) => {
              const { clears } = fields.find((f) => f.key === key) || {};
              onApply({ [key]: cleared[key], ...(clears ? { [clears]: cleared[clears] } : {}) });
            }}
            onClear={() => onApply(cleared)}
          />
        </div>
      ) : null}
    </>
  );
}

/** The main button of a list's title bar. */
export function CreateButton({ onClick, children = "Create" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-brand-600 px-3 text-[13px] font-semibold text-white transition hover:bg-brand-700"
    >
      <Plus size={14} aria-hidden /> {children}
    </button>
  );
}

/** A second button beside it. */
export function BarButton({ onClick, icon, children, ...props }) {
  const IconTag = icon;
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-paper px-3 text-[13px] font-medium text-ink-soft transition-colors hover:border-line-strong disabled:opacity-50"
      {...props}
    >
      {IconTag ? <IconTag size={15} aria-hidden /> : null}
      {children}
    </button>
  );
}

/** The one row shown while a table loads or when it has nothing. */
export function TableMessage({ columns, loading, children }) {
  return (
    <tr>
      <td colSpan={columns} className="px-3 py-10 text-center text-stone-500">
        {loading ? <Loader2 className="mx-auto h-4 w-4 animate-spin text-brand-600" aria-label="Loading" /> : children}
      </td>
    </tr>
  );
}

/** A failed action or load, shown between the title bar and the table. */
export function ListError({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="rounded-lg border border-danger/30 bg-danger-bg px-3 py-2 text-[12px] text-danger">{children}</div>
  );
}

/** Which rows are shown, rows per page, and the page buttons. `limits` may end with "all". */
export function PageBar({ page, limit, total, onPage, onLimit, noun = "", limits = [10, 20, 50, 100], loading = false }) {
  const size = limit === "all" ? total || 1 : limit;
  const pages = Math.max(1, Math.ceil((total || 0) / size));
  return (
    <div className="list-foot flex flex-wrap items-center gap-2">
      <p className="mr-auto text-[12px] text-stone-500 tabular-nums">
        {total ? `${(page - 1) * size + 1}–${Math.min(page * size, total)} of ${total} ${noun}` : ""}
      </p>
      {onLimit ? (
        <select
          value={limit}
          onChange={(event) => onLimit(event.target.value === "all" ? "all" : Number(event.target.value))}
          aria-label="Rows per page"
          className="h-7 rounded-lg border border-border bg-white px-2 text-[12px] text-stone-700 outline-none focus:border-brand-500"
        >
          {[...new Set([...limits, limit])].map((n) => <option key={n} value={n}>{n === "all" ? "All" : `${n} / page`}</option>)}
        </select>
      ) : null}
      <button type="button" className={btnOutline} disabled={loading || page <= 1} onClick={() => onPage(page - 1)}>
        <ChevronLeft size={13} aria-hidden /> Prev
      </button>
      <span className="text-[12px] text-stone-500 tabular-nums">Page {page} of {pages}</span>
      <button type="button" className={btnOutline} disabled={loading || page >= pages} onClick={() => onPage(page + 1)}>
        Next <ChevronRight size={13} aria-hidden />
      </button>
    </div>
  );
}

export function OnOff({ on, yes = "Active", no = "Inactive" }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[12px] font-semibold whitespace-nowrap ${on ? "bg-success-bg text-success" : "bg-canvas-muted text-stone-600"}`}>
      {on ? yes : no}
    </span>
  );
}

const iconButton = "inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors disabled:opacity-50";

/** Small round-up of a row's buttons, always at the right end. */
export function RowActions({ children }) {
  return <div className="flex items-center justify-end gap-1.5">{children}</div>;
}
export function EditAction({ onClick, label = "Edit", ...props }) {
  return <button type="button" className={btnIconEdit} onClick={onClick} title={label} aria-label={label} {...props}><Pencil size={13} aria-hidden /></button>;
}
export function DeleteAction({ onClick, label = "Delete", ...props }) {
  return <button type="button" className={btnIconDelete} onClick={onClick} title={label} aria-label={label} {...props}><Trash2 size={13} aria-hidden /></button>;
}
export function PowerAction({ on, onClick, ...props }) {
  const label = on ? "Turn off" : "Turn on";
  return (
    <button
      type="button"
      className={`${iconButton} ${on ? "border-warning/40 bg-warning-bg text-warning" : "border-success/30 bg-success-bg text-success"}`}
      onClick={onClick}
      title={label}
      aria-label={label}
      {...props}
    >
      <Power size={13} aria-hidden />
    </button>
  );
}
export function IconAction({ onClick, label, icon, ...props }) {
  const IconTag = icon;
  return <button type="button" className={btnIconEdit} onClick={onClick} title={label} aria-label={label} {...props}><IconTag size={13} aria-hidden /></button>;
}

/** A small picture in a table; a click shows it large. */
export function Thumb({ src, name = "", contain = false }) {
  const [open, setOpen] = useState(false);
  const [broken, setBroken] = useState(false);
  const box = "h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-line bg-canvas-muted";
  if (!src || broken) {
    return <span className={`${box} grid place-items-center text-stone-400`}><ImageIcon size={14} aria-hidden /></span>;
  }
  return (
    <>
      <button type="button" className={`${box} block`} onClick={(event) => { event.stopPropagation(); setOpen(true); }} title="View picture" aria-label={`View picture of ${name || "this row"}`}>
        <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} className={`h-full w-full ${contain ? "object-contain p-0.5" : "object-cover"}`} />
      </button>
      {open ? (
        <Modal title={name || "Picture"} size="lg" onClose={() => setOpen(false)}>
          <img src={src} alt={name} className="mx-auto max-h-[70vh] rounded-lg object-contain" />
        </Modal>
      ) : null}
    </>
  );
}

/** "Shown" or "Hidden" in one place of the shop; a click changes it. */
export function ShowHide({ on, where, onClick, ...props }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={on ? `Hide from ${where}` : `Show in ${where}`}
      className={`rounded-full border px-2 py-0.5 text-[12px] font-semibold transition-colors disabled:opacity-50 ${
        on ? "border-brand-200 bg-brand-50 text-brand-700 hover:border-brand-500" : "border-line bg-canvas-muted text-stone-600 hover:border-line-strong"
      }`}
      {...props}
    >
      {on ? "Shown" : "Hidden"}
    </button>
  );
}
