import { useEffect, useRef, useState } from "react";
import { Columns3 } from "lucide-react";
import { BarButton } from "./ListBar";

/** The "Columns" button of a list. `choice` comes from useColumnChoice. */
export function ColumnPicker({ choice }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (event) => {
      if (!ref.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  return (
    <div ref={ref} className="relative shrink-0">
      <BarButton icon={Columns3} aria-expanded={open} onClick={() => setOpen(!open)}>Columns</BarButton>
      {open ? (
        <div className="absolute top-full right-0 z-30 mt-1 w-[min(100vw-1.5rem,20rem)] rounded-lg border border-line bg-paper p-2.5 shadow-pop">
          <p className="mb-2 text-[12px] font-semibold text-ink-soft">Choose columns to show</p>
          <div className="max-h-52 space-y-1 overflow-y-auto pr-0.5">
            {choice.columns.map((col) => (
              <label
                key={col.key}
                className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-[12px] ${col.alwaysVisible ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-sunken"}`}
              >
                <input
                  type="checkbox"
                  checked={choice.keys.includes(col.key)}
                  disabled={Boolean(col.alwaysVisible)}
                  onChange={() => choice.toggle(col.key)}
                  className="accent-brand-600"
                />
                <span className="text-ink">{col.label}</span>
              </label>
            ))}
          </div>
          <div className="mt-2 flex gap-3 border-t border-line pt-2">
            <button type="button" onClick={choice.showAll} className="text-[12px] font-medium text-brand-600 hover:text-brand-800">Show all</button>
            <button type="button" onClick={choice.reset} className="text-[12px] font-medium text-muted hover:text-ink">Reset default</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
