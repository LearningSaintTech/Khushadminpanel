import { useContext } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft } from "lucide-react";
import { CrumbsContext } from "./crumbsContext";

/** The title of a form or record page, shown in the header as the last arrows of the trail. */
export function Crumbs({ title, detail, onBack }) {
  const slot = useContext(CrumbsContext);
  const trail = (
    <>
      <h1 className="crumb-arrow crumb-page">
        <span className="truncate">{title}</span>
      </h1>
      {detail ? (
        <p className="crumb-arrow crumb-detail" title={String(detail)}>
          <span className="truncate">{detail}</span>
        </p>
      ) : null}
      <button
        type="button"
        onClick={onBack}
        className="ml-1.5 grid size-7 shrink-0 place-items-center rounded-full border border-line bg-paper text-muted shadow-sm transition hover:bg-sunken hover:text-ink"
        aria-label="Back"
        title="Back"
      >
        <ArrowLeft size={14} aria-hidden />
      </button>
    </>
  );
  if (slot === undefined) return <div className="list-bar flex items-center">{trail}</div>;
  return (
    <>
      <span className="form-top" hidden />
      {slot ? createPortal(trail, slot) : null}
    </>
  );
}
