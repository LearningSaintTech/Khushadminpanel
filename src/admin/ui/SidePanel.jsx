import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { cx } from "./cx";

/**
 * Details beside a list. On wide screens it takes its own column, so the list stays in use;
 * it is the right side of the list's card (`docked`: of a ListWorkspace, up to its top edge).
 * On smaller screens it slides over the page. Esc closes it unless a pop-up is open on top.
 */
export function SidePanel({ title, subtitle, onClose, footer, children, docked = false, className = "" }) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (document.querySelector("[role=dialog],[aria-modal=true]")) return;
      closeRef.current?.();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <div className="fixed inset-0 z-30 bg-black/30 xl:hidden" onClick={onClose} aria-hidden />
      <aside
        aria-label={typeof title === "string" ? title : "Details"}
        className={cx(
          "fixed inset-y-0 right-0 z-40 flex w-full max-w-[400px] flex-col border-l border-line bg-paper shadow-xl",
          "xl:static xl:z-auto xl:shrink-0 xl:rounded-br-xl xl:shadow-none",
          docked ? "xl:w-[400px] xl:rounded-tr-xl" : "xl:w-[370px]",
          className,
        )}
      >
        <div className="flex items-start gap-2 border-b border-brand-100 bg-brand-50 px-4 py-3 xl:rounded-tr-[inherit]">
          <div className="min-w-0 flex-1">
            <div className="line-clamp-3 text-sm font-semibold text-ink">{title}</div>
            {subtitle ? <div className="mt-0.5 text-xs text-muted">{subtitle}</div> : null}
          </div>
          <button type="button" className="-mr-1 rounded-md p-1.5 text-muted hover:bg-sunken hover:text-ink" onClick={onClose} aria-label="Close details">
            <X size={16} />
          </button>
        </div>
        <div className="scrollbar-thin min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3">{children}</div>
        {footer ? <div className="flex flex-wrap gap-2 border-t border-line px-4 py-3">{footer}</div> : null}
      </aside>
    </>
  );
}

/** A titled block inside the panel. */
export function PanelSection({ title, action, children }) {
  return (
    <section>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-muted">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Label and value on one line. */
export function PanelRow({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-3 py-0.5 text-[13px]">
      <span className="shrink-0 text-muted">{label}</span>
      <span className="min-w-0 text-right break-words text-ink">{children}</span>
    </div>
  );
}

/** Steps from first to last, filled up to the one reached (-1 for none). */
export function ProgressSteps({ steps, reached }) {
  return (
    <ol className="flex">
      {steps.map((step, index) => {
        const done = index <= reached;
        return (
          <li key={step} className="min-w-0 flex-1 text-center" aria-current={index === reached ? "step" : undefined}>
            <span className="flex items-center" aria-hidden>
              <span className={cx("h-0.5 flex-1", index === 0 ? "bg-transparent" : done ? "bg-brand-500" : "bg-line")} />
              <span className={cx("size-2.5 rounded-full", done ? "bg-brand-500" : "bg-line-strong")} />
              <span className={cx("h-0.5 flex-1", index === steps.length - 1 ? "bg-transparent" : index < reached ? "bg-brand-500" : "bg-line")} />
            </span>
            <span className={cx("mt-1 block text-[12px] leading-4", index === reached ? "font-semibold text-ink" : "text-muted")}>{step}</span>
          </li>
        );
      })}
    </ol>
  );
}
