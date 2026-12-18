import { useEffect, useState } from "react";
import { AlertTriangle, Bot, History, Star, Timer } from "lucide-react";
import { ChannelBadge, CsatStars, TicketStatusBadge, formatDt, handoffReasonLabel, unwrapData } from "../supportShared";

const card = "rounded-xl border border-border bg-white p-4 shadow-sm";
const title = "flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-stone-500";

/** Why the AI handed over + its summary, SLA timer state and the customer's rating. */
export function HandoffCard({ ticket }) {
  if (!ticket) return null;
  const h = ticket.handoff || {};
  const due = ticket.firstResponseDueAt ? new Date(ticket.firstResponseDueAt) : null;
  const replied = ticket.firstResponseAt;
  const overdue = !replied && due && due < new Date();
  const hasAnything = h.reason || h.summary || ticket.ai?.turns || due || ticket.slaBreachedAt || ticket.csat?.rating;
  if (!hasAnything) return null;

  return (
    <div className={card}>
      <h2 className={title}>
        <Bot size={13} /> Handover
      </h2>
      <div className="mt-2 space-y-2 text-[11px] text-stone-700">
        {h.reason ? (
          <p>
            <span className="text-stone-400">Reason: </span>
            <span className="font-medium">{handoffReasonLabel(h.reason)}</span>
            {h.at ? <span className="text-stone-400"> · {formatDt(h.at)}</span> : null}
          </p>
        ) : ticket.ai?.turns ? (
          <p className="text-stone-500">AI handled {ticket.ai.turns} message(s), no handover yet.</p>
        ) : null}
        {h.summary ? (
          <p className="whitespace-pre-wrap rounded-lg bg-violet-50 px-2.5 py-2 text-violet-950">{h.summary}</p>
        ) : null}
        {due ? (
          <p className={`flex items-center gap-1 ${overdue || ticket.slaBreachedAt ? "text-red-700" : "text-stone-600"}`}>
            {overdue || ticket.slaBreachedAt ? <AlertTriangle size={12} /> : <Timer size={12} />}
            {replied
              ? `First reply ${formatDt(replied)}`
              : `First reply due ${formatDt(due)}${overdue ? " — overdue" : ""}`}
          </p>
        ) : null}
        {ticket.slaBreachedAt && replied ? (
          <p className="text-[10px] text-red-600">Reply deadline was missed ({formatDt(ticket.slaBreachedAt)})</p>
        ) : null}
        {ticket.reopenCount ? <p className="text-stone-500">Reopened {ticket.reopenCount} time(s)</p> : null}
        {ticket.csat?.rating ? (
          <div className="flex items-center gap-1.5">
            <Star size={12} className="text-amber-500" />
            <CsatStars rating={ticket.csat.rating} />
            {ticket.csat.comment ? <span className="text-stone-500">“{ticket.csat.comment}”</span> : null}
          </div>
        ) : ticket.csat?.requestedAt ? (
          <p className="text-stone-400">Rating asked {formatDt(ticket.csat.requestedAt)}</p>
        ) : null}
      </div>
    </div>
  );
}

/** The customer's other conversations. `fetchHistory(id)` → { tickets }. `onOpen(id)` navigates. */
export function CustomerHistoryCard({ ticketId, fetchHistory, onOpen }) {
  const [rows, setRows] = useState(null);

  useEffect(() => {
    let alive = true;
    fetchHistory(ticketId)
      .then((res) => alive && setRows(unwrapData(res)?.tickets || []))
      .catch(() => alive && setRows([]));
    return () => {
      alive = false;
    };
  }, [ticketId, fetchHistory]);

  return (
    <div className={card}>
      <h2 className={title}>
        <History size={13} /> Customer's other chats
      </h2>
      {rows == null ? (
        <p className="mt-2 text-[11px] text-stone-400">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="mt-2 text-[11px] text-stone-400">First conversation with this customer.</p>
      ) : (
        <ul className="mt-2 max-h-48 space-y-1.5 overflow-y-auto">
          {rows.map((t) => (
            <li key={t._id}>
              <button
                type="button"
                disabled={!onOpen}
                onClick={() => onOpen?.(t._id)}
                className="w-full rounded-lg border border-border px-2 py-1.5 text-left text-[11px] hover:bg-canvas-muted disabled:cursor-default"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-stone-800">{t.subject || t.ticketNumber}</span>
                  <TicketStatusBadge status={t.status} />
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-stone-400">
                  <span className="font-mono">{t.ticketNumber}</span>
                  <ChannelBadge channel={t.channel} />
                  <span>{formatDt(t.createdAt)}</span>
                  <CsatStars rating={t.csat?.rating} />
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
