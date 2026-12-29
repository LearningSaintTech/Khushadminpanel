import { useEffect, useRef, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "./ui";

/**
 * A page's filters behind one button. `count` is how many are in use, shown on the button.
 * Nothing changes until Apply; `onOpen` lets the page put its fields back to what is applied.
 * `centered` opens a large box in the middle of the screen instead of a small one under the button.
 * `extra` is shown below the fields, for settings that act at once.
 */
export function FilterMenu({ count = 0, onOpen, onApply, onReset, className = "relative", centered = false, extra = null, children }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const dialogRef = useRef(null);

  // A native modal dialog keeps the keyboard inside and sits above everything else.
  useEffect(() => {
    if (open && centered) dialogRef.current?.showModal();
  }, [open, centered]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      // The dimmed area around the centered box belongs to the dialog element itself.
      if (!rootRef.current?.contains(event.target) || event.target === dialogRef.current) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open]);

  const form = (
    <form
      {...(centered ? {} : { role: "dialog", "aria-label": "Filters" })}
      className={
        centered
          ? "flex max-h-[calc(100dvh-2rem)] flex-col"
          : "absolute top-full right-0 z-40 mt-1.5 w-[340px] max-w-[calc(100vw-1.5rem)] rounded-xl border border-line bg-paper shadow-xl"
      }
      onSubmit={(event) => {
        event.preventDefault();
        onApply();
        setOpen(false);
      }}
    >
      {centered ? (
        <div className="flex items-center justify-between border-b border-line px-4 py-3 sm:px-6">
          <h2 className="text-base font-semibold text-ink">Filters</h2>
          <button
            type="button"
            aria-label="Close filters"
            onClick={() => setOpen(false)}
            className="rounded-md p-1 text-muted hover:bg-sunken hover:text-ink"
          >
            <X size={18} aria-hidden />
          </button>
        </div>
      ) : null}
      <div className={`overflow-y-auto ${centered ? "min-h-0 flex-1" : "max-h-[calc(100vh-12rem)]"}`}>
        <div className={`grid grid-cols-2 ${centered ? "gap-x-4 gap-y-5 p-4 sm:px-6 sm:py-5 md:grid-cols-4" : "gap-3 p-4"}`}>
          {children}
        </div>
        {extra}
      </div>
      <div className={`flex justify-end gap-2 border-t border-line py-3 ${centered ? "px-4 sm:px-6" : "px-4"}`}>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            onReset();
            setOpen(false);
          }}
        >
          Reset
        </Button>
        <Button type="submit" size="sm">Apply</Button>
      </div>
    </form>
  );

  return (
    <div className={className} ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => {
          if (!open) onOpen?.();
          setOpen(!open);
        }}
        className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-colors ${
          open || count ? "border-brand-500 bg-brand-50 text-brand-700" : "border-line bg-paper text-ink-soft hover:border-line-strong"
        }`}
      >
        <SlidersHorizontal size={15} aria-hidden />
        Filters
        {count ? (
          <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand-600 px-1 text-[12px] leading-none text-white tabular-nums">
            {count}
          </span>
        ) : null}
      </button>
      {open && centered ? (
        <dialog
          ref={dialogRef}
          aria-label="Filters"
          className="m-auto w-[960px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-line bg-paper text-ink shadow-2xl backdrop:bg-black/40"
        >
          {form}
        </dialog>
      ) : open ? (
        form
      ) : null}
    </div>
  );
}

/** The filters in use, each removable, so a filtered list never looks like the full one. `items`: { key, label }. */
export function ActiveFilters({ items, onRemove, onClear }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          onClick={() => onRemove(item.key)}
          aria-label={`Remove filter ${item.label}`}
          className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-2.5 py-1 text-[12px] font-medium text-brand-700 hover:border-brand-500"
        >
          {item.label} <X size={12} aria-hidden />
        </button>
      ))}
      <button type="button" onClick={onClear} className="px-1.5 text-[12px] font-medium text-muted hover:text-ink">
        Clear all
      </button>
    </div>
  );
}
