import { cloneElement, isValidElement, useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { cx } from "./cx";
import { Icon } from "./icons";

/* ---------- Form controls ---------- */

const controlBase = "w-full rounded-lg border bg-paper text-[13px] text-ink shadow-[0_1px_0_rgb(15_23_42/0.02)] outline-none transition placeholder:text-subtle disabled:cursor-not-allowed disabled:bg-sunken disabled:text-muted";
const controlTone = (invalid) => (invalid
  ? "border-danger-600/60 focus:border-danger-600 focus:ring-2 focus:ring-danger-600/15"
  : "border-line hover:border-line-strong focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20");

export function Input({ invalid = false, className = "", ...props }) {
  return <input className={cx(controlBase, controlTone(invalid), "h-8 px-2.5", className)} aria-invalid={invalid || undefined} {...props} />;
}

export function Textarea({ invalid = false, className = "", ...props }) {
  return <textarea className={cx(controlBase, controlTone(invalid), "min-h-20 px-2.5 py-1.5 leading-5", className)} aria-invalid={invalid || undefined} {...props} />;
}

export function Select({ invalid = false, className = "", children, ...props }) {
  return (
    <div className={cx("relative", className)}>
      <select className={cx(controlBase, controlTone(invalid), "h-8 appearance-none pr-7 pl-2.5")} aria-invalid={invalid || undefined} {...props}>
        {children}
      </select>
      <Icon name="chevronsUpDown" size={14} className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-subtle" />
    </div>
  );
}

export function Field({ label, hint, error, required = false, htmlFor, className = "", children }) {
  const fallbackId = useId();
  const messageId = `${htmlFor || fallbackId}-message`;
  const hasMessage = Boolean(error || hint);
  // Links the error/hint to the control so screen readers announce it.
  const control = hasMessage && isValidElement(children)
    ? cloneElement(children, { "aria-describedby": messageId })
    : children;
  return (
    <div className={className}>
      {label ? (
        <label htmlFor={htmlFor} className="mb-1 block text-xs font-medium text-ink-soft">
          {label}
          {required ? <span className="ml-0.5 text-danger-600">*</span> : null}
        </label>
      ) : null}
      {control}
      {error ? (
        <p id={messageId} className="mt-1 flex items-center gap-1 text-[12px] text-danger-700" role="alert">
          <Icon name="alertCircle" size={12} />
          {error}
        </p>
      ) : hint ? <p id={messageId} className="mt-1 text-[12px] text-muted">{hint}</p> : null}
    </div>
  );
}

/* ---------- Buttons ---------- */

const buttonVariants = {
  primary: "bg-brand-600 text-white shadow-sm hover:bg-brand-700 active:bg-brand-800 border border-brand-700/20",
  secondary: "border border-line bg-paper text-ink shadow-[0_1px_0_rgb(15_23_42/0.03)] hover:border-line-strong hover:bg-sunken",
  danger: "border border-danger-700/20 bg-danger-600 text-white shadow-sm hover:bg-danger-700",
  "danger-soft": "border border-danger-600/20 bg-danger-50 text-danger-700 hover:bg-danger-600/15",
  success: "border border-success-700/20 bg-success-600 text-white shadow-sm hover:bg-success-700",
  ghost: "border border-transparent text-ink-soft hover:bg-sunken hover:text-ink",
};

const buttonSizes = {
  sm: "h-7 gap-1 rounded-md px-2 text-xs",
  md: "h-8 gap-1.5 rounded-lg px-3 text-[13px]",
  lg: "h-9 gap-2 rounded-lg px-4 text-[13px]",
  icon: "h-8 w-8 rounded-lg",
  "icon-sm": "h-7 w-7 rounded-md",
};

function buttonClass({ variant = "primary", size = "md", className = "" } = {}) {
  return cx(
    "inline-flex shrink-0 items-center justify-center font-medium whitespace-nowrap transition select-none disabled:pointer-events-none disabled:opacity-50",
    buttonVariants[variant],
    buttonSizes[size],
    className,
  );
}

export function Button({ variant = "primary", size = "md", loading = false, icon, iconRight, className = "", children, disabled, type = "button", ...props }) {
  return (
    <button type={type} className={buttonClass({ variant, size, className })} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading ? <Spinner size={size === "sm" ? 12 : 14} /> : icon ? <Icon name={icon} size={size === "sm" ? 13 : 15} /> : null}
      {children}
      {iconRight && !loading ? <Icon name={iconRight} size={size === "sm" ? 13 : 15} /> : null}
    </button>
  );
}

/* ---------- Feedback ---------- */

function Spinner({ size = 16, className = "" }) {
  return (
    <svg className={cx("animate-spin", className)} width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Skeleton({ className = "" }) {
  return <span className={cx("block animate-pulse rounded-md bg-line/70", className)} />;
}

const alertTones = {
  error: { box: "border-danger-600/20 bg-danger-50 text-danger-700", icon: "alertCircle" },
  success: { box: "border-success-600/20 bg-success-50 text-success-700", icon: "checkCircle" },
  warning: { box: "border-warning-600/25 bg-warning-50 text-warning-700", icon: "alertTriangle" },
  info: { box: "border-info-600/20 bg-info-50 text-info-700", icon: "info" },
};

export function Alert({ tone = "error", title, children, action, onDismiss, className = "" }) {
  const style = alertTones[tone] || alertTones.error;
  return (
    <div className={cx("flex items-start gap-2 rounded-lg border px-3 py-2 text-[13px]", style.box, className)} role={tone === "error" ? "alert" : "status"}>
      <Icon name={style.icon} size={15} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        {children ? <div className={cx("leading-5", title && "mt-0.5 opacity-90")}>{children}</div> : null}
      </div>
      {action}
      {onDismiss ? (
        <button type="button" className="-m-1 rounded-md p-1 opacity-70 hover:opacity-100" onClick={onDismiss} aria-label="Dismiss">
          <Icon name="x" size={16} />
        </button>
      ) : null}
    </div>
  );
}

const badgeTones = {
  success: "bg-success-50 text-success-700 ring-success-600/20",
  danger: "bg-danger-50 text-danger-700 ring-danger-600/20",
  warning: "bg-warning-50 text-warning-700 ring-warning-600/25",
  info: "bg-info-50 text-info-700 ring-info-600/20",
  brand: "bg-brand-50 text-brand-700 ring-brand-600/20",
  violet: "bg-violet-50 text-violet-700 ring-violet-600/20",
  teal: "bg-teal-50 text-teal-700 ring-teal-600/20",
  sky: "bg-sky-50 text-sky-700 ring-sky-600/20",
  indigo: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
  neutral: "bg-sunken text-ink-soft ring-line-strong/60",
};

const dotTones = {
  success: "bg-success-600",
  danger: "bg-danger-600",
  warning: "bg-warning-600",
  info: "bg-info-600",
  brand: "bg-brand-600",
  violet: "bg-violet-600",
  teal: "bg-teal-600",
  sky: "bg-sky-600",
  indigo: "bg-indigo-600",
  neutral: "bg-subtle",
};

export function Badge({ tone = "neutral", dot = false, className = "", children }) {
  return (
    <span data-tone={badgeTones[tone] ? tone : "neutral"} className={cx("inline-flex items-center gap-1 rounded-full px-1.5 py-px text-[12px] font-medium whitespace-nowrap ring-1 ring-inset", badgeTones[tone] || badgeTones.neutral, className)}>
      {dot ? <span className={cx("h-1.5 w-1.5 rounded-full", dotTones[tone] || dotTones.neutral)} /> : null}
      {children}
    </span>
  );
}

const avatarTones = [
  "bg-brand-100 text-brand-800",
  "bg-info-50 text-info-700",
  "bg-success-50 text-success-700",
  "bg-warning-50 text-warning-700",
  "bg-[#f3e8ff] text-[#7e22ce]",
  "bg-[#fce7f3] text-[#be185d]",
];

export function Avatar({ name = "", size = 32, className = "" }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() || "").join("") || "?";
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return (
    <span
      className={cx("inline-grid shrink-0 place-items-center rounded-full font-semibold", avatarTones[hash % avatarTones.length], className)}
      style={{ width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.38)) }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

/* ---------- Layout ---------- */

// A load failure (not "no data"): message plus a retry button.
export function ErrorState({ title = "Could not load this", message, onRetry, className = "" }) {
  return (
    <div className={cx("flex flex-col items-center justify-center px-6 py-10 text-center", className)} role="alert">
      <span className="grid h-10 w-10 place-items-center rounded-full bg-danger-50 text-danger-600">
        <Icon name="alertTriangle" size={20} />
      </span>
      <p className="mt-3 text-sm font-semibold text-ink">{title}</p>
      {message ? <p className="mt-1 max-w-sm text-[13px] text-muted">{message}</p> : null}
      {onRetry ? <Button className="mt-4" size="sm" variant="secondary" icon="refresh" onClick={onRetry}>Try again</Button> : null}
    </div>
  );
}

export function EmptyState({ icon = "inbox", title, description, action, className = "" }) {
  return (
    <div className={cx("flex flex-col items-center justify-center px-5 py-10 text-center", className)}>
      <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-50 text-brand-600 ring-4 ring-brand-50/50">
        <Icon name={icon} size={18} />
      </span>
      <p className="mt-3 text-[13px] font-semibold text-ink">{title}</p>
      {description ? <p className="mt-1 max-w-sm text-xs text-muted">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

/* ---------- Overlays ---------- */

export function Modal({ open = true, title, description, onClose, children, footer, size = "md", dismissible = true }) {
  const titleId = useId();
  const panelRef = useRef(null);
  const closeRef = useRef(onClose);
  const dismissibleRef = useRef(dismissible);
  useEffect(() => {
    closeRef.current = onClose;
    dismissibleRef.current = dismissible;
  });

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const panel = panelRef.current;
    // An explicit data-autofocus wins; otherwise the first form field, then the first button.
    const focusable = panel?.querySelector("[data-autofocus]:not([disabled])")
      || panel?.querySelector("input:not([disabled]), select:not([disabled]), textarea:not([disabled])")
      || panel?.querySelector("button:not([data-close]):not([disabled])");
    (focusable || panel)?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKey(event) {
      if (event.key === "Escape" && dismissibleRef.current) closeRef.current?.();
      if (event.key !== "Tab" || !panel) return;
      const nodes = [...panel.querySelectorAll("a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex='-1'])")];
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      if (previous && document.contains(previous)) previous.focus?.();
    };
  }, [open]);

  if (!open) return null;
  const width = { sm: "max-w-sm", md: "max-w-md", lg: "max-w-lg", xl: "max-w-2xl", "2xl": "max-w-4xl" }[size];

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 animate-fade-in bg-ink/40 backdrop-blur-[2px]" onClick={() => dismissible && onClose?.()} aria-hidden="true" />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cx("relative w-full animate-pop-in rounded-2xl border border-line bg-paper shadow-pop outline-none", width)}
      >
        <div className="flex items-start justify-between gap-4 px-6 pt-5">
          <div>
            <h2 id={titleId} className="text-base font-semibold text-ink">{title}</h2>
            {description ? <p className="mt-1 text-sm leading-6 text-muted">{description}</p> : null}
          </div>
          {dismissible ? (
            <button type="button" data-close className="-mt-1 -mr-2 rounded-lg p-1.5 text-muted hover:bg-sunken hover:text-ink" onClick={onClose} aria-label="Close">
              <Icon name="x" size={18} />
            </button>
          ) : null}
        </div>
        {children ? <div className="px-6 pt-4 text-sm text-ink-soft">{children}</div> : null}
        {footer ? <div className="mt-6 flex flex-col-reverse gap-2 rounded-b-2xl border-t border-line bg-sunken/60 px-6 py-4 sm:flex-row sm:justify-end">{footer}</div> : <div className="h-6" />}
      </div>
    </div>,
    document.body,
  );
}

/* ---------- Data display ---------- */

/** Page numbers to show: first, last and two either side of the current page, with gaps as "…". */
function pageWindow(current, pages) {
  const wanted = new Set([1, pages, current - 2, current - 1, current, current + 1, current + 2]);
  const list = [...wanted].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return list.flatMap((n, index) => (index && n - list[index - 1] > 1 ? [`gap-${n}`, n] : [n]));
}

/** `onLimit` adds a rows-per-page picker with the `limits` choices. */
export function Pagination({ page, limit, total, onPage, onLimit, limits = [10, 25, 50, 100] }) {
  const safeLimit = limit || 10;
  const pages = Math.max(1, Math.ceil((total || 0) / safeLimit));
  const current = Math.min(page, pages);
  const from = total ? (current - 1) * safeLimit + 1 : 0;
  const to = total ? Math.min(current * safeLimit, total) : 0;

  return (
    <div className="flex shrink-0 flex-col gap-2 border-t border-line bg-paper px-4 py-2 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3">
        <p>
          {total ? (
            <>Showing <span className="font-medium text-ink tabular-nums">{from}–{to}</span> of <span className="font-medium text-ink tabular-nums">{total}</span></>
          ) : "No results"}
        </p>
        {onLimit ? (
          <label className="flex items-center gap-1.5">
            Rows per page
            <select
              className="h-7 rounded-md border border-line bg-paper px-1.5 text-xs text-ink focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
              value={safeLimit}
              onChange={(event) => onLimit(Number(event.target.value))}
            >
              {[...new Set([...limits, safeLimit])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        ) : null}
      </div>
      <nav className="flex items-center gap-1" aria-label="Pages">
        <Button variant="secondary" size="icon-sm" disabled={current <= 1} onClick={() => onPage(current - 1)} aria-label="Previous page">
          <Icon name="chevronLeft" size={14} />
        </Button>
        {pages > 1 ? pageWindow(current, pages).map((n) => (typeof n === "string" ? (
          <span key={n} className="px-1 text-subtle">…</span>
        ) : (
          <button
            key={n}
            type="button"
            onClick={() => onPage(n)}
            aria-current={n === current ? "page" : undefined}
            className={cx(
              "h-7 min-w-7 rounded-md px-1.5 text-xs tabular-nums transition",
              n === current ? "bg-brand-600 font-medium text-white" : "text-ink-soft hover:bg-sunken",
            )}
          >
            {n}
          </button>
        ))) : <span className="px-1 tabular-nums">Page 1 of 1</span>}
        <Button variant="secondary" size="icon-sm" disabled={current >= pages} onClick={() => onPage(current + 1)} aria-label="Next page">
          <Icon name="chevronRight" size={14} />
        </Button>
      </nav>
    </div>
  );
}

