import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { AlertTriangle, UserPlus, Zap } from "lucide-react";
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
  customerLabel,
  refId,
  unwrapData,
} from "../../../../../shared/support/supportShared";
import { formatDateTime as formatDt } from "../../../../../shared/lib/formatDate";
import { tableScrollShell, thClass } from "../../../../../shared/lib/classNames";
import { BarButton, IconAction, ListBar, ListError, PageBar, RowActions, TableMessage } from "../../../../../shared/ui/ListBar";
import { Button, Field, Modal, Select } from "../../../../../shared/ui/ui";
import { tableHeadClass } from "../../../../../shared/ui/styles";
import { useSupportSocket } from "../../../../../shared/support/desk/useSupportSocket";
import { useAdminPath } from "../../../../../shared/ui/useAdminPath";

const words = (value) => {
  const text = value.replace(/_/g, " ").toLowerCase();
  return text[0].toUpperCase() + text.slice(1);
};
const choices = (values) => [{ id: "", label: "All" }, ...values.map((id) => ({ id, label: words(id) }))];
const STATUSES = choices(TICKET_STATUSES);
const PRIORITIES = choices(TICKET_PRIORITIES);
const CHANNEL_CHOICES = choices(CHANNELS);

export default function SupportTicketList() {
  const navigate = useNavigate();
  const ap = useAdminPath();

  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get("tab") === "queue" ? "queue" : "all");
  const [tickets, setTickets] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState({
    page: 1,
    limit: 20,
    search: "",
    status: "",
    priority: "",
    channel: "",
    agent: "",
    late: searchParams.get("late") === "1" ? "1" : "",
  });
  const change = (values) => setQuery((prev) => ({ ...prev, page: 1, ...values }));
  const [agents, setAgents] = useState([]);
  /** The ticket to assign, or "next" for the first one waiting. */
  const [assignModal, setAssignModal] = useState(null);
  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [assigning, setAssigning] = useState(false);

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
          ? await getSupportTicketQueue(query.page, query.limit)
          : await getSupportTickets({
              page: query.page,
              limit: query.limit,
              search: query.search || undefined,
              status: query.status || undefined,
              priority: query.priority || undefined,
              channel: query.channel || undefined,
              unassigned: query.agent === "none",
              breached: query.late === "1",
            });
      const data = unwrapData(res);
      const list = data?.tickets || data?.items || [];
      setTickets(list);
      setTotal(data?.pagination?.total ?? list.length);
      setError("");
    } catch (err) {
      setError(err?.message || "Failed to load tickets");
      setTickets([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [tab, query]);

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
        setAssignModal(null);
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

  const next = assignModal === "next";
  const filtered = query.search || query.status || query.priority || query.channel || query.agent || query.late;

  return (
    <div className="text-stone-900">
      <ListBar
        title="Support tickets"
        lead={
          <span className="flex items-center gap-2">
            <Select
              className="sm:w-40"
              value={tab}
              onChange={(event) => {
                setTab(event.target.value);
                change({});
              }}
              aria-label="Which tickets"
            >
              <option value="all">All tickets</option>
              <option value="queue">Waiting for an agent</option>
            </Select>
            {connected ? <span className="text-[12px] whitespace-nowrap text-success">Updates live</span> : null}
          </span>
        }
        search={
          tab === "all"
            ? { value: query.search, placeholder: "Search ticket number or subject", live: true, onSearch: (search) => change({ search }) }
            : undefined
        }
        fields={
          tab === "all"
            ? [
                { key: "status", label: "Status", type: "select", value: query.status, options: STATUSES },
                { key: "priority", label: "Priority", type: "select", value: query.priority, options: PRIORITIES },
                { key: "channel", label: "Channel", type: "select", value: query.channel, options: CHANNEL_CHOICES },
                { key: "agent", label: "Agent", type: "select", value: query.agent, options: [{ id: "", label: "All" }, { id: "none", label: "No agent yet" }] },
                { key: "late", label: "Reply", type: "select", value: query.late, options: [{ id: "", label: "All" }, { id: "1", label: "Overdue" }], wide: true },
              ]
            : []
        }
        onApply={change}
      >
        <BarButton
          icon={Zap}
          onClick={() => {
            setSelectedAgentId("");
            setAssignModal("next");
          }}
        >
          Assign next
        </BarButton>
      </ListBar>
      <ListError>{error}</ListError>

      <div className={tableScrollShell}>
        <table className="w-full min-w-[960px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              {["Ticket", "Subject", "Customer", "Channel", "Status", "Priority", "Agent", "Updated"].map((name) => (
                <th key={name} className={thClass}>{name}</th>
              ))}
              <th className={`${thClass} w-20 text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className={`divide-y divide-border/60 ${loading ? "opacity-60" : ""}`}>
            {!tickets.length ? (
              <TableMessage columns={9} loading={loading}>
                {tab === "queue" ? "Nobody is waiting." : filtered ? "No ticket matches." : "No tickets yet."}
              </TableMessage>
            ) : (
              tickets.map((ticket) => (
                <tr
                  key={ticket._id}
                  className="cursor-pointer hover:bg-canvas-muted/50"
                  onClick={() => navigate(ap(`support-tickets/${ticket._id}`))}
                >
                  <td className="whitespace-nowrap tabular-nums text-stone-600">
                    {ticket.ticketNumber || ticket._id?.slice(-6)}
                      {ticket.orderCode ? <div className="text-stone-400">{ticket.orderCode}</div> : null}
                  </td>
                  <td className="max-w-[220px] ">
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
                  <td className="text-stone-600">
                    {(() => {
                      const w = customerLabel(ticket);
                      return w.name || w.phone || (ticket.customerId ? "—" : "Guest");
                    })()}
                  </td>
                  <td>
                    <ChannelBadge channel={ticket.channel} />
                  </td>
                  <td>
                    <TicketStatusBadge status={ticket.status} />
                    {ticket.csat?.rating ? (
                      <div className="mt-0.5">
                        <CsatStars rating={ticket.csat.rating} />
                      </div>
                    ) : null}
                  </td>
                  <td>
                    <PriorityBadge priority={ticket.priority} />
                  </td>
                  <td className="text-stone-600">{agentLabel(ticket)}</td>
                  <td className="text-stone-500">{formatDt(ticket.lastMessageAt || ticket.updatedAt)}</td>
                  <td className="text-right" onClick={(e) => e.stopPropagation()}>
                    <RowActions>
                      {["RESOLVED", "CLOSED"].includes(String(ticket.status || "").toUpperCase()) ? null : (
                        <IconAction icon={UserPlus} label="Assign to an agent" onClick={() => openAssign(ticket)} />
                      )}
                    </RowActions>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <PageBar
        page={query.page}
        limit={query.limit}
        total={total}
        loading={loading}
        noun="tickets"
        onPage={(page) => change({ page })}
        onLimit={(limit) => change({ limit })}
      />

      {assignModal ? (
        <Modal
          title={next ? "Assign the next ticket" : "Assign ticket"}
          description={next ? "Gives the ticket that has waited longest to this agent." : assignModal.ticketNumber || assignModal.subject}
          onClose={() => setAssignModal(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setAssignModal(null)}>Cancel</Button>
              <Button loading={assigning} disabled={!selectedAgentId} onClick={next ? handleAssignNext : handleAssign}>Assign</Button>
            </>
          }
        >
          <Field label="Agent" htmlFor="assign-agent">
            <Select id="assign-agent" value={selectedAgentId} onChange={(event) => setSelectedAgentId(event.target.value)}>
              <option value="">Choose an agent</option>
              {agents.map((a) => (
                <option key={a._id} value={a._id}>{a.name} ({a.assignedTicketsCount ?? 0} open)</option>
              ))}
            </Select>
          </Field>
        </Modal>
      ) : null}
    </div>
  );
}
