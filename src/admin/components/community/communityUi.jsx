import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { btnOutline } from "../Section/sectionShared";
import { Crumbs } from "../../ui/Crumbs";
import { authorLabel, shortId, statusPill } from "./communityShared";

export { ListBar, TableMessage } from "../../ui/ListBar";

/** "content_removed" → "Content removed". */
function readable(value) {
  const text = String(value || "").replace(/[._]+/g, " ").trim().toLowerCase();
  return text ? text[0].toUpperCase() + text.slice(1) : "—";
}

export function Status({ value, label }) {
  if (!value) return <span className="text-stone-500">—</span>;
  return <span className={`${statusPill(value)} whitespace-nowrap`}>{label || readable(value)}</span>;
}

export function CursorBar({ pager, list, noun }) {
  return (
    <div className="list-foot flex flex-wrap items-center gap-2">
      <p className="mr-auto text-[12px] text-stone-500">
        {list.items.length ? `${list.items.length} ${noun} on this page` : ""}
      </p>
      <button type="button" className={btnOutline} disabled={list.loading || pager.page <= 1} onClick={pager.previous}>
        Prev
      </button>
      <span className="text-[12px] text-stone-500">Page {pager.page}</span>
      <button
        type="button"
        className={btnOutline}
        disabled={list.loading || !list.hasMore || !list.nextCursor}
        onClick={() => pager.next(list.nextCursor)}
      >
        Next
      </button>
    </div>
  );
}

/** A user's name and username, with a link when `to` is given. `user`: undefined = loading, null = not found. */
export function Person({ user, id, to }) {
  if (!id) return <span className="text-stone-500">—</span>;
  const name = user ? authorLabel(user, id) : user === undefined ? "Loading…" : shortId(id);
  return (
    <div className="min-w-0">
      {to ? (
        <Link to={to} className="font-medium text-brand-700 hover:underline" onClick={(event) => event.stopPropagation()}>
          {name}
        </Link>
      ) : (
        <p className={user ? "font-medium text-stone-800" : "text-stone-500"}>{name}</p>
      )}
      {user?.username ? <p className="text-[12px] text-stone-500">@{user.username}</p> : null}
    </div>
  );
}

/** One record on its own page: trail on top, sections in one card, buttons at the bottom. */
export function RecordPage({ title, detail, loading, error, onClose, busy, actions, children }) {
  return (
    <div className="text-stone-900">
      <Crumbs title={title} detail={detail} onBack={onClose} />
      <article className="text-[13px] text-stone-800">
        {loading || error ? (
          <section>
            {loading ? (
              <Loader2 className="mx-auto my-10 h-5 w-5 animate-spin text-brand-600" aria-label="Loading" />
            ) : (
              <p className="py-10 text-center text-stone-500">{error}</p>
            )}
          </section>
        ) : (
          children
        )}
        <div className="form-foot flex flex-wrap items-center justify-end gap-2">
          <button type="button" className={btnOutline} disabled={busy} onClick={onClose}>Close</button>
          {loading || error ? null : actions}
        </div>
      </article>
    </div>
  );
}

export function RecordSection({ title, hint, children }) {
  return (
    <section>
      <div className="box-head">
        <h2 className="text-xs font-semibold text-stone-900">{title}</h2>
        {hint ? <p className="mt-0.5 text-[12px] text-stone-500">{hint}</p> : null}
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

/** Label and value pairs. `items`: [label, value, wide?]; empty entries are skipped. */
export function Facts({ items }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 md:grid-cols-4">
      {items.filter(Boolean).map(([label, value, wide]) => (
        <div key={label} className={`min-w-0 ${wide ? "col-span-2 md:col-span-4" : ""}`}>
          <dt className="text-[12px] text-stone-500">{label}</dt>
          <dd className="mt-0.5 font-medium break-words whitespace-pre-wrap text-stone-900">{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
