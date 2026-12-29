import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { CheckCircle2, Loader2, PackageX, RefreshCw, Repeat, Truck, Wallet } from "lucide-react";
import {
  getAgentQuickReplies,
  getMySupportTicket,
  getMyTicketCustomerChat,
  getMyTicketCustomerHistory,
  getMyTicketHistory,
  getMyTicketMessagesPage,
  runMyTicketOrderAction,
  sendMyTicketMessage,
  setMyTicketStatus,
} from "../supportAgentApi";
import {
  ChannelBadge,
  PriorityBadge,
  TicketStatusBadge,
  btnPrimary,
  btnSecondary,
  customerLabel,
  refId,
  unwrapData,
} from "../../../shared/support/supportShared";
import { formatDateTime as formatDt } from "../../../shared/lib/formatDate";
import { Crumbs } from "../../../shared/ui/Crumbs";
import { inputClass } from "../../../shared/lib/classNames";
import { SupportMediaBlock } from "../../../shared/support/SupportChatMessage";
import ConversationPanel from "../../../shared/support/desk/ConversationPanel";
import { CustomerHistoryCard, HandoffCard } from "../../../shared/support/desk/TicketSideCards";
import { RETURN_REASON_OPTIONS } from "../../../shared/support/supportRoomConstants";
import { trackingRefreshMessage } from "../../../shared/support/supportRoomConstants";

const ACTIONS = {
  return: {
    title: "Start a return",
    icon: PackageX,
    confirm: "Create a return request for this item? The warehouse team approves and books the pickup.",
  },
  exchange: {
    title: "Start an exchange",
    icon: Repeat,
    confirm: "Create an exchange for this item? If the new size is in stock it is approved automatically.",
  },
  "refund-request": {
    title: "Request a wallet refund",
    icon: Wallet,
    confirm: "Send this refund request? An admin must approve it before money reaches the customer's Khush Wallet.",
  },
  "sync-tracking": {
    title: "Refresh tracking",
    icon: Truck,
    confirm: "Fetch the latest tracking from the courier for this order?",
  },
};

function OrderActionModal({ action, ticket, onClose, onDone }) {
  const meta = ACTIONS[action];
  const item = ticket.selectedItem || {};
  const [note, setNote] = useState("");
  const [returnReason, setReturnReason] = useState("SIZE");
  const [description, setDescription] = useState("");
  const [desiredSize, setDesiredSize] = useState("");
  const [desiredColor, setDesiredColor] = useState("");
  const [amount, setAmount] = useState(() => {
    const n = Number(item.finalPayable ?? item.subtotalAfterDiscount ?? 0);
    return n > 0 ? String(n) : "";
  });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!note.trim()) {
      toast.error("Write a short reason — it is saved on the order and in the chat notes");
      return;
    }
    const body = { reason: note.trim(), itemId: item.itemId ? String(item.itemId) : undefined, sku: item.sku || undefined };
    if (action === "return") {
      body.returnReason = returnReason;
      body.description = description.trim();
    } else if (action === "exchange") {
      if (!desiredSize.trim()) {
        toast.error("Enter the size the customer wants");
        return;
      }
      body.exchangeReason = note.trim();
      body.desiredSize = desiredSize.trim();
      if (desiredColor.trim()) body.desiredColor = desiredColor.trim();
    } else if (action === "refund-request") {
      const amt = Number(amount);
      if (!Number.isFinite(amt) || amt <= 0) {
        toast.error("Enter a valid amount");
        return;
      }
      body.amount = amt;
    }
    if (!window.confirm(meta.confirm)) return;
    setBusy(true);
    try {
      const res = await runMyTicketOrderAction(ticket._id, action, body);
      if (action === "sync-tracking") {
        const { ok, text } = trackingRefreshMessage((res?.data?.data || res?.data || res)?.summary);
        (ok ? toast.success : toast.error)(text);
      } else {
        toast.success(
          action === "refund-request"
            ? "Refund request sent for approval"
            : `${action === "return" ? "Return" : "Exchange"} created`
        );
      }
      onDone();
    } catch (err) {
      toast.error(err?.message || "Action failed", { duration: 7000 });
    } finally {
      setBusy(false);
    }
  };

  const Icon = meta.icon;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md space-y-3 rounded-xl bg-white p-4 shadow-xl"
      >
        <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
          <Icon size={16} className="text-brand-600" /> {meta.title}
        </h2>
        <p className="rounded-lg bg-canvas-muted px-2.5 py-2 text-[12px] text-stone-600">
          Order <b className="font-mono">{ticket.orderCode || "—"}</b>
          {item.name ? ` · ${item.name}` : ""}
          {item.variant?.size ? ` (${item.variant.size})` : ""}
          {item.status ? ` · ${String(item.status).replace(/_/g, " ").toLowerCase()}` : ""}
        </p>

        {action === "return" ? (
          <>
            <label className="block space-y-1 text-[12px]">
              <span className="font-medium text-stone-700">Return reason</span>
              <select className={`${inputClass} w-full`} value={returnReason} onChange={(e) => setReturnReason(e.target.value)}>
                {RETURN_REASON_OPTIONS.map((r) => (
                  <option key={r.key} value={r.key}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-[12px]">
              <span className="font-medium text-stone-700">What the customer said</span>
              <textarea className={`${inputClass} w-full`} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
            </label>
          </>
        ) : null}

        {action === "exchange" ? (
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1 text-[12px]">
              <span className="font-medium text-stone-700">New size *</span>
              <input className={`${inputClass} w-full`} value={desiredSize} onChange={(e) => setDesiredSize(e.target.value)} placeholder="e.g. L" />
            </label>
            <label className="block space-y-1 text-[12px]">
              <span className="font-medium text-stone-700">Colour (if different)</span>
              <input className={`${inputClass} w-full`} value={desiredColor} onChange={(e) => setDesiredColor(e.target.value)} />
            </label>
          </div>
        ) : null}

        {action === "refund-request" ? (
          <label className="block space-y-1 text-[12px]">
            <span className="font-medium text-stone-700">Amount (₹) — to Khush Wallet</span>
            <input type="number" min="1" step="0.01" className={`${inputClass} w-full`} value={amount} onChange={(e) => setAmount(e.target.value)} />
            <span className="block text-[12px] text-stone-500">
              Cannot be more than what is still refundable on this item. An admin approves it.
            </span>
          </label>
        ) : null}

        <label className="block space-y-1 text-[12px]">
          <span className="font-medium text-stone-700">Your reason (internal) *</span>
          <input className={`${inputClass} w-full`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Customer received size M, wants L" />
        </label>

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className={btnSecondary} onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className={btnPrimary} disabled={busy}>
            {busy ? "Working…" : "Continue"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function TicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState(null);
  const [otherActivity, setOtherActivity] = useState(null);
  const fetchOtherChat = useCallback((otherId) => getMyTicketCustomerChat(id, otherId), [id]);
  const [statusBusy, setStatusBusy] = useState(false);

  const loadTicket = useCallback(
    async ({ quiet = false } = {}) => {
      try {
        const [ticketRes, histRes] = await Promise.all([getMySupportTicket(id), getMyTicketHistory(id)]);
        setTicket(unwrapData(ticketRes));
        const histData = unwrapData(histRes);
        const timeline = histData?.timeline || histData?.history || histData?.items || [];
        setHistory(timeline.filter((h) => h.kind !== "MESSAGE"));
      } catch (err) {
        if (quiet) {
          // Chat moved to someone else while open.
          if (/not found|not assigned|access/i.test(err?.message || "")) {
            toast("This chat is no longer assigned to you");
            navigate("/support-agent/tickets");
          }
          return;
        }
        toast.error(err?.message || "Failed to load ticket");
        navigate("/support-agent/tickets");
      } finally {
        setLoading(false);
      }
    },
    [id, navigate]
  );

  useEffect(() => {
    setLoading(true);
    loadTicket();
  }, [loadTicket]);

  const onTicketEvent = useCallback(
    (event, payload) => {
      if (event === "ticket:status" && payload?.status) setTicket((t) => (t ? { ...t, status: payload.status } : t));
      loadTicket({ quiet: true });
    },
    [loadTicket]
  );

  const changeStatus = async (status, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setStatusBusy(true);
    try {
      await setMyTicketStatus(id, status);
      toast.success(status === "RESOLVED" ? "Chat resolved — the customer is asked to rate it" : "Status updated");
      loadTicket({ quiet: true });
    } catch (err) {
      toast.error(err?.message || "Status update failed");
    } finally {
      setStatusBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="animate-spin text-brand-600" size={28} />
      </div>
    );
  }

  if (!ticket) return null;

  const who = customerLabel(ticket);
  const status = String(ticket.status || "").toUpperCase();
  const isTerminal = ["RESOLVED", "CLOSED"].includes(status);
  const item = ticket.selectedItem;
  const hasOrder = Boolean(ticket.orderId);

  return (
    <div className="flex flex-col gap-2.5 lg:h-full">
      <Crumbs title={ticket.ticketNumber || "Chat"} detail={ticket.subject} onBack={() => navigate("/support-agent/tickets")} />
      <div className="grid min-h-0 flex-1 gap-2.5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="scrollbar-thin space-y-2.5 lg:overflow-y-auto">
          <div className="rounded-xl border border-border bg-white p-3 shadow-sm">
            <div className="flex flex-wrap items-center gap-1.5">
              <ChannelBadge channel={ticket.channel} />
              <TicketStatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
            </div>
            <h2 className="mt-2 text-[15px] font-semibold text-stone-900">{ticket.subject}</h2>
            <p className="mt-2 whitespace-pre-wrap text-[12px] text-stone-600">{ticket.description || "—"}</p>
            <SupportMediaBlock images={ticket.images} videos={ticket.videos} className="mt-2" />
            <dl className="mt-4 grid grid-cols-2 gap-2 text-[12px]">
              <div>
                <dt className="text-stone-400">Customer</dt>
                <dd>{who.name || "—"}</dd>
              </div>
              <div>
                <dt className="text-stone-400">Phone</dt>
                <dd>{who.phone || "—"}</dd>
              </div>
              <div>
                <dt className="text-stone-400">Issue type</dt>
                <dd className="font-medium">{ticket.issueType?.replace(/_/g, " ") || "—"}</dd>
              </div>
              <div>
                <dt className="text-stone-400">Created</dt>
                <dd>{formatDt(ticket.createdAt)}</dd>
              </div>
              {hasOrder ? (
                <div className="col-span-2">
                  <dt className="text-stone-400">Order</dt>
                  <dd>
                    <span className="font-mono text-[12px]">{ticket.orderCode || "—"}</span>
                    {item ? (
                      <span className="text-stone-600">
                        {" "}
                        · {item.name || ticket.product?.name}
                        {item.variant?.size ? ` (${item.variant.size})` : ""}
                        {item.status ? ` · ${String(item.status).replace(/_/g, " ").toLowerCase()}` : ""}
                      </span>
                    ) : null}
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>

          <HandoffCard ticket={ticket} />

          {!isTerminal ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                className={`${btnPrimary} flex items-center justify-center gap-1`}
                disabled={statusBusy}
                onClick={() => changeStatus("RESOLVED", "Mark this chat as resolved?")}
              >
                <CheckCircle2 size={14} /> Resolve
              </button>
              {status === "WAITING_CUSTOMER" ? (
                <button type="button" className={btnSecondary} disabled={statusBusy} onClick={() => changeStatus("IN_PROGRESS")}>
                  Stop waiting
                </button>
              ) : (
                <button type="button" className={btnSecondary} disabled={statusBusy} onClick={() => changeStatus("WAITING_CUSTOMER")}>
                  Wait for customer
                </button>
              )}
            </div>
          ) : status === "RESOLVED" ? (
            <button type="button" className={`${btnSecondary} w-full`} disabled={statusBusy} onClick={() => changeStatus("IN_PROGRESS")}>
              Reopen
            </button>
          ) : null}

          {hasOrder && status !== "CLOSED" ? (
            <div className="rounded-xl border border-border bg-white p-3 shadow-sm">
              <h2 className="text-[12px] font-semibold uppercase tracking-wide text-stone-500">Order actions</h2>
              <p className="mt-1 text-[12px] text-stone-400">
                Each action is logged on the order and as a note in this chat. Refunds need an admin's approval.
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {Object.entries(ACTIONS).map(([key, a]) => {
                  const Icon = a.icon;
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`${btnSecondary} flex items-center justify-center gap-1`}
                      onClick={() => setAction(key)}
                    >
                      <Icon size={13} /> {a.title.replace(/^(Start an?|Request a|Refresh) /, "").replace(/^\w/, (c) => c.toUpperCase())}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <CustomerHistoryCard
            key={id}
            ticketId={id}
            customerId={refId(ticket.customerId)}
            fetchHistory={getMyTicketCustomerHistory}
            fetchChat={fetchOtherChat}
            onOpen={(tid) => navigate(`/support-agent/tickets/${tid}`)}
            activity={otherActivity}
          />

          {history.length > 0 && (
            <div className="rounded-xl border border-border bg-white p-3 shadow-sm">
              <h2 className="flex items-center gap-1 text-[12px] font-semibold uppercase tracking-wide text-stone-500">
                <RefreshCw size={12} /> History
              </h2>
              <ul className="mt-2 max-h-40 space-y-2 overflow-y-auto text-[12px] text-stone-600">
                {history.map((h, i) => (
                  <li key={h._id || i} className="border-l-2 border-brand-200 pl-2">
                    <span className="font-medium">{String(h.action || h.type || h.kind || "").replace(/_/g, " ")}</span>
                    {h.note ? ` — ${h.note}` : ""}
                    <div className="text-stone-400">{formatDt(h.createdAt || h.at)}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <ConversationPanel
          ticketId={id}
          status={ticket.status}
          channel={ticket.channel}
          fetchMessages={getMyTicketMessagesPage}
          sendMessage={sendMyTicketMessage}
          fetchQuickReplies={getAgentQuickReplies}
          onTicketEvent={onTicketEvent}
          onOtherActivity={setOtherActivity}
        />
      </div>

      {action ? (
        <OrderActionModal
          action={action}
          ticket={ticket}
          onClose={() => setAction(null)}
          onDone={() => {
            setAction(null);
            loadTicket({ quiet: true });
          }}
        />
      ) : null}
    </div>
  );
}
