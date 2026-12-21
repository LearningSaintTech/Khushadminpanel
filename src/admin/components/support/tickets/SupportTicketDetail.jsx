import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, Loader2, Trash2 } from "lucide-react";
import { useAdminPanelBasePath } from "../../../../context/AdminPanelBasePathContext";
import { getSupportAgents } from "../../../apis/SupportAgentapi";
import {
  assignSupportTicket,
  deleteSupportTicket,
  getSupportCustomerHistory,
  getSupportQuickReplies,
  getSupportTicketById,
  getSupportTicketHistory,
  getSupportTicketMessagesPage,
  resolveSupportTicket,
  sendSupportTicketMessage,
  updateSupportTicketStatus,
} from "../../../apis/SupportTicketapi";
import {
  ChannelBadge,
  PriorityBadge,
  STAFF_SETTABLE_STATUSES,
  TicketStatusBadge,
  btnPrimary,
  btnSecondary,
  customerLabel,
  formatDt,
  inputClass,
  refId,
  unwrapData,
} from "../supportShared";
import { SupportMediaBlock } from "../SupportChatMessage";
import ConversationPanel from "../desk/ConversationPanel";
import { CustomerHistoryCard, HandoffCard } from "../desk/TicketSideCards";

export default function SupportTicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const basePath = useAdminPanelBasePath();
  const ap = useCallback(
    (suffix) => `${basePath}/${String(suffix || "").replace(/^\/+/, "")}`.replace(/\/+/g, "/"),
    [basePath]
  );

  const [ticket, setTicket] = useState(null);
  const [history, setHistory] = useState([]);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAgentId, setSelectedAgentId] = useState("");

  const loadTicket = useCallback(
    async ({ quiet = false } = {}) => {
      try {
        const [ticketRes, histRes] = await Promise.all([getSupportTicketById(id), getSupportTicketHistory(id)]);
        const ticketData = unwrapData(ticketRes);
        const t = ticketData?.ticket || ticketData;
        setTicket(t);
        setSelectedAgentId(refId(t?.assignedAgentId));
        const histData = unwrapData(histRes);
        const timeline = histData?.timeline || histData?.history || histData?.items || [];
        setHistory(timeline.filter((h) => h.kind !== "MESSAGE"));
      } catch (err) {
        if (quiet) return;
        toast.error(err?.message || "Failed to load ticket");
        navigate(ap("support-tickets"));
      } finally {
        setLoading(false);
      }
    },
    [id, navigate, ap]
  );

  useEffect(() => {
    setLoading(true);
    loadTicket();
  }, [loadTicket]);

  useEffect(() => {
    (async () => {
      try {
        const res = await getSupportAgents(1, 100, "", "");
        const data = unwrapData(res);
        setAgents(data?.agents || data?.items || []);
      } catch {
        setAgents([]);
      }
    })();
  }, []);

  const [otherActivity, setOtherActivity] = useState(null);
  const onTicketEvent = useCallback(
    (event, payload) => {
      if (event === "ticket:status" && payload?.status) {
        setTicket((t) => (t ? { ...t, status: payload.status } : t));
      }
      loadTicket({ quiet: true });
    },
    [loadTicket]
  );

  const handleAssign = async () => {
    if (!selectedAgentId) {
      toast.error("Select an agent");
      return;
    }
    try {
      await assignSupportTicket(id, selectedAgentId);
      toast.success("Assigned");
      loadTicket({ quiet: true });
    } catch (err) {
      toast.error(err?.message || "Assign failed");
    }
  };

  const handleStatus = async (status) => {
    try {
      await updateSupportTicketStatus(id, status);
      toast.success("Status updated");
      loadTicket({ quiet: true });
    } catch (err) {
      toast.error(err?.message || "Status update failed");
    }
  };

  const handleResolve = async () => {
    try {
      await resolveSupportTicket(id);
      toast.success("Ticket resolved");
      loadTicket({ quiet: true });
    } catch (err) {
      toast.error(err?.message || "Resolve failed");
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Soft-delete this ticket?")) return;
    try {
      await deleteSupportTicket(id);
      toast.success("Ticket deleted");
      navigate(ap("support-tickets"));
    } catch (err) {
      toast.error(err?.message || "Delete failed");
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
  const order = ticket.order || ticket.orderId;
  const status = String(ticket.status || "").toUpperCase();
  const isTerminal = ["RESOLVED", "CLOSED"].includes(status);
  const item = ticket.selectedItem;

  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <button type="button" className={`${btnSecondary} flex items-center gap-1.5`} onClick={() => navigate(ap("support-tickets"))}>
          <ArrowLeft size={14} />
          Back
        </button>
        <div className="flex flex-wrap items-center gap-2">
          <ChannelBadge channel={ticket.channel} />
          <TicketStatusBadge status={ticket.status} />
          <PriorityBadge priority={ticket.priority} />
          <button type="button" className="rounded-lg p-1.5 text-danger hover:bg-danger-bg" onClick={handleDelete} title="Delete">
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="space-y-3 overflow-y-auto">
          <div className="rounded-xl border border-border bg-white p-4 shadow-sm">
            <p className="font-mono text-[10px] text-stone-500">{ticket.ticketNumber}</p>
            <h1 className="mt-1 text-base font-semibold text-stone-900">{ticket.subject}</h1>
            <p className="mt-2 whitespace-pre-wrap text-[11px] text-stone-600">{ticket.description || "—"}</p>
            <SupportMediaBlock images={ticket.images} videos={ticket.videos} className="mt-2" />
            <dl className="mt-4 grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <dt className="text-stone-400">Issue type</dt>
                <dd className="font-medium">{ticket.issueType?.replace(/_/g, " ") || "—"}</dd>
              </div>
              <div>
                <dt className="text-stone-400">Created</dt>
                <dd>{formatDt(ticket.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-stone-400">Customer</dt>
                <dd>{who.name || (ticket.customerId ? "—" : "Guest")}</dd>
              </div>
              <div>
                <dt className="text-stone-400">Phone</dt>
                <dd>{who.phone || "—"}</dd>
              </div>
              {who.email ? (
                <div className="col-span-2">
                  <dt className="text-stone-400">Email</dt>
                  <dd>{who.email}</dd>
                </div>
              ) : null}
              {order && (
                <div className="col-span-2">
                  <dt className="text-stone-400">Order</dt>
                  <dd className="font-mono text-[10px]">
                    {ticket.orderCode || (typeof order === "object" ? order.orderId || order._id : order)}
                    {item ? (
                      <span className="ml-1 font-sans text-stone-600">
                        · {item.name || ticket.product?.name}
                        {item.variant?.size ? ` (${item.variant.size})` : ""}
                        {item.status ? ` · ${String(item.status).replace(/_/g, " ").toLowerCase()}` : ""}
                      </span>
                    ) : null}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <HandoffCard ticket={ticket} />

          <div className="rounded-xl border border-border bg-white p-4 shadow-sm">
            <h2 className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">Actions</h2>
            <div className="mt-3 space-y-2">
              <select
                className={`${inputClass} w-full`}
                value={selectedAgentId}
                onChange={(e) => setSelectedAgentId(e.target.value)}
                disabled={status === "CLOSED"}
              >
                <option value="">Unassigned</option>
                {agents
                  .filter((a) => a.status === "OPEN")
                  .map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name}
                    </option>
                  ))}
              </select>
              <button type="button" className={`${btnSecondary} w-full`} disabled={status === "CLOSED"} onClick={handleAssign}>
                Assign agent
              </button>
              <select className={`${inputClass} w-full`} value={status} onChange={(e) => handleStatus(e.target.value)}>
                {status === "BOT" ? <option value="BOT">BOT (AI)</option> : null}
                {STAFF_SETTABLE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
              {!isTerminal && (
                <button type="button" className={`${btnPrimary} w-full`} onClick={handleResolve}>
                  Mark resolved
                </button>
              )}
            </div>
          </div>

          <CustomerHistoryCard
            key={id}
            ticketId={id}
            customerId={refId(ticket.customerId)}
            fetchHistory={getSupportCustomerHistory}
            activity={otherActivity}
            onOpen={(tid) => navigate(ap(`support-tickets/${tid}`))}
          />

          {history.length > 0 && (
            <div className="rounded-xl border border-border bg-white p-4 shadow-sm">
              <h2 className="text-[11px] font-semibold uppercase tracking-wide text-stone-500">History</h2>
              <ul className="mt-2 max-h-48 space-y-2 overflow-y-auto text-[10px] text-stone-600">
                {history.map((h, i) => (
                  <li key={h._id || i} className="border-l-2 border-brand-200 pl-2">
                    <span className="font-medium">{String(h.action || h.type || "").replace(/_/g, " ")}</span>
                    {h.byType ? <span className="text-stone-400"> · {String(h.byType).toLowerCase()}</span> : null}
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
          fetchMessages={getSupportTicketMessagesPage}
          sendMessage={sendSupportTicketMessage}
          fetchQuickReplies={getSupportQuickReplies}
          onTicketEvent={onTicketEvent}
          onOtherActivity={setOtherActivity}
          placeholder="Reply as admin…"
        />
      </div>
    </div>
  );
}
