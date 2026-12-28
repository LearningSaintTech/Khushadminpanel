import { Package, RefreshCw, Truck } from "lucide-react";

const btnDocSmLabel =
  "inline-flex items-center justify-center gap-0.5 rounded border border-brand-200 bg-brand-50 px-1.5 py-0.5 text-[12px] font-medium text-brand-700 transition hover:bg-brand-100 disabled:opacity-50";
const btnDocSmManifest =
  "inline-flex items-center justify-center gap-0.5 rounded border border-border bg-canvas-muted px-1.5 py-0.5 text-[12px] font-medium text-stone-700 transition hover:bg-white disabled:opacity-50";
const btnDocSmReprint =
  "inline-flex items-center justify-center gap-0.5 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[12px] font-medium text-amber-800 transition hover:bg-amber-100 disabled:opacity-50";

const ICON = 10;

export function DocLabelButton({
  loading,
  loadingType,
  disabled,
  onClick,
  title,
  showText = true,
  className = "",
  downloaded = false,
}) {
  const busy = loading && loadingType === "label";
  const btnClass = downloaded ? btnDocSmReprint : btnDocSmLabel;
  const labelText = busy ? "…" : downloaded ? "Reprint" : "Label";
  const defaultTitle = downloaded ? "Reprint shipping label" : "Download shipping label";
  return (
    <button
      type="button"
      disabled={disabled || busy}
      onClick={onClick}
      title={title ?? defaultTitle}
      className={`${btnClass} ${className}`.trim()}
    >
      {busy ? (
        <RefreshCw size={ICON} className="shrink-0 animate-spin" />
      ) : (
        <Truck size={ICON} className="shrink-0" />
      )}
      {showText ? labelText : null}
    </button>
  );
}

export function DocManifestButton({
  loading,
  loadingType,
  disabled,
  onClick,
  title,
  showText = true,
  className = "",
}) {
  const busy = loading && loadingType === "manifest";
  return (
    <button
      type="button"
      disabled={disabled || busy}
      onClick={onClick}
      title={title}
      className={`${btnDocSmManifest} ${className}`.trim()}
    >
      {busy ? (
        <RefreshCw size={ICON} className="shrink-0 animate-spin" />
      ) : (
        <Package size={ICON} className="shrink-0" />
      )}
      {showText ? (busy ? "…" : "Manifest") : null}
    </button>
  );
}
