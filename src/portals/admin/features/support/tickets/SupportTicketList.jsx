import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { AlertTriangle, Loader2, Search, UserPlus, Wifi, Zap } from "lucide-react";
import { getSupportAgents } from "../agents/supportAgentsApi";
import {
  assignNextSupportTicket,
  assignSupportTicket,
  getSupportTicketQueue,
  getSupportTickets,
} from "./supportTicketsApi";
import {
  CHANNELS,
  ChannelBadge,
  CsatStars,
  PriorityBadge,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  TicketStatusBadge,
  btnPrimary,
  btnSecondary,
  tableShell,
  customerLabel,
  refId,
  unwrapData,
} from "../../../../../shared/support/supportShared";
import { formatDateTime as formatDt } from "../../../../../shared/lib/formatDate";
import { inputClass } from "../../../../../shared/lib/classNames";
import { useSupportSocket } from "../../../../../shared/support/desk/useSupportSocket";
import { useAdminPath } from "../../../../../shared/ui/useAdminPath";

const LIMIT = 20;

export default function SupportTicketList() {
  const navigate = useNavigate();
  const ap = useAdminPath();

  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get("tab") === "queue" ? "queue" : "all");
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [channelFilter, setChannelFilter] = useState("");
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [breachedOnly, setBreachedOnly] = useState(searchParams.get("late") === "1");
  const [agents, setAgents] = useState([]);
  const [assignModal, setAssignModal] = useState(null);
  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [tab, debouncedSearch, statusFilter, priorityFilter, channelFilter, unassignedOnly, breachedOnly]);

  useEffect(() => {
    (async () => {
      try {
        const res = await getSupportAgents(1, 100, "", "OPEN");
        const data = unwrapData(res);
        setAgents(data?.agents || data?.items || []);
      } catch {
        setAgents([]);
      }
    })();
  }, []);

  const fetchTickets = async () => {
    setLoading(true);
    try {
      const res =
        tab === "queue"
          ? await getSupportTicketQueue(page, LIMIT)
          : await getSupportTickets({
              page,
              limit: LIMIT,
              search: debouncedSearch || undefined,
              status: statusFilter || undefined,
              priority: priorityFilter || undefined,
              channel: channelFilter || undefined,
              unassigned: unassignedOnly,
              breached: breachedOnly,
            });
      const data = unwrapData(res);
      setTickets(data?.tickets || data?.items || []);
      const pag = data?.pagination || {};
      setTotalPages(pag.totalPages || 1);
    } catch (err) {
      toast.error(err?.message || "Failed to load tickets");
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [tab, page, debouncedSearch, statusFilter, priorityFilter, channelFilter, unassignedOnly, breachedOnly]);

  // Live: refresh the visible page (debounced) when any ticket changes.
  const refreshTimer = useRef(null);
  const fetchRef = useRef(fetchTickets);
  fetchRef.current = fetchTickets;
  const scheduleRefresh = () => {
    clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => fetchRef.current(), 1200);
  };
  useEffect(() => () => clearTimeout(refreshTimer.current), []);
  const { connected } = useSupportSocket({
    handlers: {
      "ticket:new": scheduleRefresh,
      "ticket:updated": scheduleRefresh,
      "ticket:status": scheduleRefresh,
      "queue:changed": scheduleRefresh,
      "ticket:sla_breach": (p) => {
        toast.error(`Reply overdue on ${p?.ticketNumber || "a ticket"} — priority ${p?.priority || "raised"}`, {
          id: `sla-${p?.ticketId}`,
          duration: 8000,
        });
        scheduleRefresh();
      },
    },
  });

  const openAssign = (ticket) => {
    const status = String(ticket?.status || "").toUpperCase();
    if (["RESOLVED", "CLOSED"].includes(status)) {
      toast.error("Cannot assign a resolved/closed ticket. Reopen it first.");
      return;
    }
    setAssignModal(ticket);
    setSelectedAgentId(refId(ticket?.assignedAgentId));
  };

  const handleAssign = async () => {
    if (!assignModal || !selectedAgentId) {
      toast.error("Select an agent");
      return;
    }
    const status = String(assignModal?.status || "").toUpperCase();
    if (["RESOLVED", "CLOSED"].includes(status)) {
      toast.error("Cannot assign a resolved/closed ticket. Reopen it first.");
      setAssignModal(null);
      return;
    }
    setAssigning(true);
    try {
      await assignSupportTicket(assignModal._id, selectedAgentId);
      toast.success("Ticket assigned");
      setAssignModal(null);
      fetchTickets();
    } catch (err) {
      toast.error(err?.message || "Assign failed");
    } finally {
      setAssigning(false);
    }
  };

  const handleAssignNext = async () => {
    if (!selectedAgentId) {
      toast.error("Select an agent first");
      return;
    }
    setAssigning(true);
    try {
      const res = await assignNextSupportTicket(selectedAgentId);
      const data = unwrapData(res);
      const ticket = data?.ticket;
      if (ticket?._id) {
        toast.success("Next ticket assigned");
        navigate(ap(`support-tickets/${ticket._id}`));
      } else {
        toast.success(data?.message || "No tickets in queue");
        fetchTickets();
      }
    } catch (err) {
      toast.error(err?.message || "Assign next failed");
    } finally {
      setAssigning(false);
    }
  };

  const agentLabel = (ticket) => {
    const a = ticket.assignedAgentId;
    if (!a) return "Unassigned";
    if (typeof a === "object") return a.name || a.ticketNumber || "Agent";
    return "Assigned";
  };

  return (
    <div>
      <div className="list-bar flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-stone-900">Support Tickets</h1>
          <p className="flex items-center gap-1.5 text-[12px] text-stone-500">
            Customer chat support queue
            {connected ? (
              <span className="inline-flex items-center gap-1 text-emerald-600">
                <Wifi size={11} /> live
              </span>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            className={inputClass}
            value={selectedAgentId}
            onChange={(e) => setSelectedAgentId(e.target.value)}
          >
            <option value="">Select agent…</option>
            {agents.map((a) => (
              <option key={a._id} value={a._id}>
                {a.name} ({a.assignedTicketsCount ?? 0} active)
              </option>
            ))}
          </select>
          <button
            type="button"
            className={`${btnPrimary} flex items-center gap-1.5`}
            disabled={assigning || !selectedAgentId}
            onClick={handleAssignNext}
          >
            <Zap size={14} />
            Assign next
          </button>
        </div>
      </div>

      <div className="list-bar flex items-end gap-2 pb-0!">
        {["all", "queue"].map((t) => (
          <button
            key={t}
            type="button"
            className={`border-b-2 px-3 py-2 text-[12px] font-semibold capitalize transition ${
              tab === t
                ? "border-brand-600 text-brand-700"
                : "border-transparent text-stone-500 hover:text-stone-800"
            }`}
            onClick={() => setTab(t)}
          >
            {t === "queue" ? "Open queue" : "All tickets"}
          </button>
        ))}
      </div>

      {tab === "all" && (
        <div className="list-bar flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              className={`${inputClass} pl-8`}
              placeholder="Search ticket #, subject…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className={inputClass} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            {TICKET_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, " ")}
              </option>
            ))}
          </select>
          <select className={inputClass} value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
            <option value="">All priorities</option>
            {TICKET_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <select className={inputClass} value={channelFilter} onChange={(e) => setChannelFilter(e.target.value)}>
            <option value="">All channels</option>
            {CHANNELS.map((c) => (
              <option key={c} value={c}>
                {c.replace(/_/g, " ").toLowerCase()}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-1 text-[12px] text-stone-600">
            <input type="checkbox" checked={unassignedOnly} onChange={(e) => setUnassignedOnly(e.target.checked)} />
            Unassigned
          </label>
          <label className="flex items-center gap-1 text-[12px] text-stone-600">
            <input type="checkbox" checked={breachedOnly} onChange={(e) => setBreachedOnly(e.target.checked)} />
            Reply overdue
          </label>
        </div>
      )}

      <div className={tableShell}>
        <table className="min-w-full text-left text-[12px]">
          <thead className="sticky top-0 z-10 bg-canvas-muted text-[12px] font-semibold uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-3 py-2">Ticket</th>
              <th className="px-3 py-2">Subject</th>
              <th className="px-3 py-2">Customer</th>
              <th className="px-3 py-2">Channel</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Priority</th>
              <th className="px-3 py-2">Agent</th>
              <th className="px-3 py-2">Updated</th>
              <th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={9} className="px-3 py-8 text-center">
                  <Loader2 className="mx-auto animate-spin text-stone-400" size={20} />
                </td>
              </tr>
            ) : tickets.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-3 py-8 text-center text-stone-500">
                  No tickets found
                </td>
              </tr>
            ) : (
              tickets.map((ticket) => (
                <tr
                  key={ticket._id}
                  className="cursor-pointer hover:bg-canvas-muted/50"
                  onClick={() => navigate(ap(`support-tickets/${ticket._id}`))}
                >
                  <td className="px-3 py-2 font-mono text-[12px] text-stone-600">
                    {ticket.ticketNumber || ticket._id?.slice(-6)}
                      {ticket.orderCode ? <div className="text-stone-400">{ticket.orderCode}</div> : null}
                  </td>
                  <td className="max-w-[220px] px-3 py-2">
                    <div className="flex items-center gap-1 truncate font-medium text-stone-900">
                      {ticket.slaBreachedAt ? (
                        <AlertTriangle size={12} className="shrink-0 text-red-600" title="Reply deadline missed" />
                      ) : null}
                      <span className="truncate">{ticket.subject || "—"}</span>
                        {ticket.customerOpenChats > 1 ? (
                          <span className="shrink-0 rounded-full bg-amber-100 px-1.5 text-[12px] font-medium text-amber-900">
                            {ticket.customerOpenChats} open chats
                          </span>
                        ) : null}
                      {ticket.unreadAgentCount > 0 ? (
                        <span className="shrink-0 rounded-full bg-brand-600 px-1.5 text-[12px] text-white">
                          {ticket.unreadAgentCount}
                        </span>
                      ) : null}
                    </div>
                    {ticket.lastMessage ? (
                      <div className="truncate text-[12px] text-stone-400">{ticket.lastMessage}</div>
                    ) : null}
                  </td>
                  <td className="px-3 py-2 text-stone-600">
                    {(() => {
                      const w = customerLabel(ticket);
                      return w.name || w.phone || (ticket.customerId ? "—" : "Guest");
                    })()}
                  </td>
                  <td className="px-3 py-2">
                    <ChannelBadge channel={ticket.channel} />
                  </td>
                  <td className="px-3 py-2">
                    <TicketStatusBadge status={ticket.status} />
                    {ticket.csat?.rating ? (
                      <div className="mt-0.5">
                        <CsatStars rating={ticket.csat.rating} />
                      </div>
                    ) : null}
                  </td>
                  <td className="px-3 py-2">
                    <PriorityBadge priority={ticket.priority} />
                  </td>
                  <td className="px-3 py-2 text-stone-600">{agentLabel(ticket)}</td>
                  <td className="px-3 py-2 text-stone-500">{formatDt(ticket.lastMessageAt || ticket.updatedAt)}</td>
                  <td className="px-3 py-2 text-right" onClick={(e) => e.stopPropagation()}>
                    {!["RESOLVED", "CLOSED"].includes(String(ticket.status || "").toUpperCase()) && (
                      <button
                        type="button"
                        className="rounded-lg p-1.5 text-stone-500 hover:bg-canvas-muted hover:text-brand-600"
                        title="Assign agent"
                        onClick={() => openAssign(ticket)}
                      >
                        <UserPlus size={14} />
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="list-foot flex items-center justify-between text-[12px] text-stone-500">
        <span>Page {page} of {totalPages}</span>
        <div className="flex gap-2">
          <button type="button" className={btnSecondary} disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </button>
          <button type="button" className={btnSecondary} disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </button>
        </div>
      </div>

      {assignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-4 shadow-xl">
            <h2 className="text-sm font-semibold text-stone-900">Assign ticket</h2>
            <p className="mt-1 text-[12px] text-stone-500">
              {assignModal.ticketNumber || assignModal.subject}
            </p>
            <select
              className={`${inputClass} mt-3 w-full`}
              value={selectedAgentId}
              onChange={(e) => setSelectedAgentId(e.target.value)}
            >
              <option value="">Select agent…</option>
              {agents.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.name}
                </option>
              ))}
            </select>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className={btnSecondary} onClick={() => setAssignModal(null)}>
                Cancel
              </button>
              <button type="button" className={btnPrimary} disabled={assigning} onClick={handleAssign}>
                {assigning ? "Assigning…" : "Assign"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
