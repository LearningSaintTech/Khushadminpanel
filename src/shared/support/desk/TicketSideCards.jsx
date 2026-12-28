import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Bot, History, Star, Timer, X } from "lucide-react";
import { SupportChatMessageBubble } from "../SupportChatMessage";
import { ChannelBadge, CsatStars, TicketStatusBadge, handoffReasonLabel, unwrapData } from "../supportShared";
import { formatDateTime as formatDt } from "../../lib/formatDate";

const card = "rounded-xl border border-border bg-white p-4 shadow-sm";
const title = "flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-stone-500";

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
      <div className="mt-2 space-y-2 text-[12px] text-stone-700">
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
          <p className="text-[12px] text-red-600">Reply deadline was missed ({formatDt(ticket.slaBreachedAt)})</p>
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

const OPEN = ["BOT", "OPEN", "ASSIGNED", "IN_PROGRESS", "WAITING_CUSTOMER"];

/** Another chat of the same customer, to read only. */
function ChatPreviewModal({ row, load, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    load(row._id)
      .then((res) => alive && setData(unwrapData(res)))
      .catch((err) => alive && setError(err?.message || "Could not load this chat"));
    return () => {
      alive = false;
    };
  }, [row._id, load]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Customer's other chat"
        className="flex max-h-[80vh] w-full max-w-lg flex-col rounded-xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-stone-900">{row.subject || row.ticketNumber}</p>
            <p className="text-[12px] text-stone-500">
              {row.orderCode ? `Order ${row.orderCode} · ` : ""}Read only: {row.status === "BOT" ? "the AI is handling this chat" : "this chat is not yours"}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="text-stone-500 hover:text-stone-900">
            <X size={16} />
          </button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {error ? <p className="text-[12px] text-red-700">{error}</p> : null}
          {!data && !error ? <p className="text-[12px] text-stone-400">Loading…</p> : null}
          {data?.hasOlder ? <p className="text-center text-[12px] text-stone-400">Showing the latest 50 messages</p> : null}
          {(data?.messages || []).map((m) => (
            <SupportChatMessageBubble key={m._id} msg={m} />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * The customer's other conversations. `fetchHistory(id)` → { tickets }. `onOpen(id)` navigates.
 * `fetchChat(otherId)`: when given, chats that are not `mine` open read-only here instead.
 * `activity`: latest event from another chat; reloads the list when it is this customer's.
 */
export function CustomerHistoryCard({ ticketId, customerId = null, fetchHistory, fetchChat, onOpen, activity = null }) {
  const [rows, setRows] = useState(null);
  const [preview, setPreview] = useState(null);
  const [version, setVersion] = useState(0);
  const rowsRef = useRef([]);
  const reloadTimer = useRef(null);
  useEffect(() => {
    rowsRef.current = rows || [];
  }, [rows]);

  useEffect(() => {
    if (!activity || reloadTimer.current) return;
    const ours =
      (customerId && activity.customerId && String(activity.customerId) === String(customerId)) ||
      rowsRef.current.some((r) => String(r._id) === String(activity.ticketId));
    if (!ours) return;
    // Later events must not cancel this reload, so the timer is cleared only on unmount.
    reloadTimer.current = setTimeout(() => {
      reloadTimer.current = null;
      setVersion((v) => v + 1);
    }, 500);
  }, [activity, customerId]);
  useEffect(
    () => () => {
      clearTimeout(reloadTimer.current);
      reloadTimer.current = null;
    },
    []
  );

  useEffect(() => {
    let alive = true;
    fetchHistory(ticketId)
      .then((res) => alive && setRows(unwrapData(res)?.tickets || []))
      .catch(() => alive && setRows([]));
    return () => {
      alive = false;
    };
  }, [ticketId, fetchHistory, version]);

  const openCount = (rows || []).filter((r) => OPEN.includes(r.status)).length;
  const open = (t) => (fetchChat && !t.mine ? setPreview(t) : onOpen?.(t._id));

  return (
    <div className={card}>
      <h2 className={title}>
        <History size={13} /> Customer's other chats{openCount ? <span className="rounded-full bg-amber-100 px-1.5 text-[12px] normal-case text-amber-900">{openCount} open</span> : null}
      </h2>
      {rows == null ? (
        <p className="mt-2 text-[12px] text-stone-400">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="mt-2 text-[12px] text-stone-400">First conversation with this customer.</p>
      ) : (
        <ul className="mt-2 max-h-48 space-y-1.5 overflow-y-auto">
          {rows.map((t) => (
            <li key={t._id}>
              <button
                type="button"
                disabled={!onOpen && !fetchChat}
                onClick={() => open(t)}
                className="w-full rounded-lg border border-border px-2 py-1.5 text-left text-[12px] hover:bg-canvas-muted disabled:cursor-default"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-stone-800">{t.subject || t.ticketNumber}</span>
                  <TicketStatusBadge status={t.status} />
                </div>
                {t.lastMessage ? <p className="mt-0.5 truncate text-[12px] text-stone-500">{t.lastMessage}</p> : null}
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px] text-stone-400">
                  <span className="font-mono">{t.orderCode || t.ticketNumber}</span>
                  <ChannelBadge channel={t.channel} />
                  <span>{formatDt(t.createdAt)}</span>
                  <CsatStars rating={t.csat?.rating} />
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
      {preview ? <ChatPreviewModal row={preview} load={fetchChat} onClose={() => setPreview(null)} /> : null}
    </div>
  );
}
