import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Loader2 } from "lucide-react";
import { getMySupportTickets } from "../../apis/supportAgentApi";
import {
  ChannelBadge,
  CsatStars,
  PriorityBadge,
  TicketStatusBadge,
  btnSecondary,
  customerLabel,
  formatDt,
  tableShell,
  unwrapData,
} from "../../../admin/components/support/supportShared";
import { useSupportSocket } from "../../../admin/components/support/desk/useSupportSocket";

const PAGE_SIZE = 100; // backend max per page
const MAX_PAGES = 10;

const TABS = [
  { key: "active", label: "Active", status: "ASSIGNED,IN_PROGRESS,WAITING_CUSTOMER", all: true },
  { key: "new", label: "New", status: "ASSIGNED", all: true },
  { key: "waiting", label: "Waiting on customer", status: "WAITING_CUSTOMER", all: true },
  { key: "resolved", label: "Resolved", status: "RESOLVED" },
  { key: "all", label: "All", status: "" },
];

const PRIORITY_RANK = { HIGH: 0, MEDIUM: 1, LOW: 2 };

export default function TicketList() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("active");
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const currentTab = TABS.find((t) => t.key === tab) || TABS[0];

  const fetchTickets = useCallback(
    async ({ quiet = false } = {}) => {
      if (!quiet) setLoading(true);
      try {
        if (currentTab.all) {
          // Live tabs: every chat, no page cap (pages of 100 until done).
          let all = [];
          for (let p = 1; p <= MAX_PAGES; p += 1) {
            const data = unwrapData(await getMySupportTickets({ page: p, limit: PAGE_SIZE, status: currentTab.status }));
            all = all.concat(data?.tickets || []);
            if (p >= (data?.pagination?.totalPages || 1)) break;
          }
          // Unread first, then high priority, then oldest waiting customer message.
          all.sort(
            (a, b) =>
              (b.unreadAgentCount > 0) - (a.unreadAgentCount > 0) ||
              (PRIORITY_RANK[a.priority] ?? 1) - (PRIORITY_RANK[b.priority] ?? 1) ||
              new Date(b.lastMessageAt || b.updatedAt || 0) - new Date(a.lastMessageAt || a.updatedAt || 0)
          );
          setTickets(all);
          setTotalPages(1);
        } else {
          const data = unwrapData(
            await getMySupportTickets({ page, limit: 20, status: currentTab.status || undefined })
          );
          setTickets(data?.tickets || []);
          setTotalPages(data?.pagination?.totalPages || 1);
        }
        setLoadError("");
      } catch (err) {
        // A quiet refresh that fails keeps the chats already on screen.
        if (!quiet) {
          setTickets([]);
          setLoadError(err?.message || "Please check your connection.");
        }
      } finally {
        if (!quiet) setLoading(false);
      }
    },
    [currentTab, page]
  );

  useEffect(() => {
    setPage(1);
  }, [tab]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const timer = useRef(null);
  const fetchRef = useRef(fetchTickets);
  fetchRef.current = fetchTickets;
  const soon = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => fetchRef.current({ quiet: true }), 700);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  useSupportSocket({
    handlers: {
      "ticket:assigned": soon,
      "ticket:updated": soon,
      "ticket:status": soon,
      "ticket:message": soon,
      "tickets:released": soon,
      "ticket:sla_breach": soon,
      connect: soon,
    },
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-stone-900">My chats</h1>
        <p className="text-[11px] text-stone-500">Chats given to you. Updates live — no need to refresh.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
              tab === t.key ? "bg-brand-600 text-white" : "bg-white text-stone-600 ring-1 ring-border hover:bg-canvas-muted"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className={tableShell}>
        <table className="min-w-full text-left text-[11px]">
          <thead className="sticky top-0 z-10 bg-canvas-muted text-[10px] font-semibold uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-3 py-2">Ticket</th>
              <th className="px-3 py-2">Subject / last message</th>
              <th className="px-3 py-2">Customer</th>
              <th className="px-3 py-2">Channel</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Priority</th>
              <th className="px-3 py-2">Last activity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-3 py-10 text-center">
                  <Loader2 className="mx-auto animate-spin text-stone-400" size={22} />
                </td>
              </tr>
            ) : loadError ? (
              <tr>
                <td colSpan={7} className="px-3 py-10 text-center" role="alert">
                  <p className="font-medium text-stone-900">Couldn&apos;t load your chats</p>
                  <p className="mt-1 text-stone-500">They are still assigned to you. {loadError}</p>
                  <button type="button" className={`${btnSecondary} mt-3`} onClick={() => fetchTickets()}>
                    Retry
                  </button>
                </td>
              </tr>
            ) : tickets.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-10 text-center text-stone-500">
                  No chats in this view
                </td>
              </tr>
            ) : (
              tickets.map((ticket) => {
                const who = customerLabel(ticket);
                const unread = ticket.unreadAgentCount > 0;
                return (
                  <tr
                    key={ticket._id}
                    className={`cursor-pointer hover:bg-canvas-muted/60 ${unread ? "bg-brand-50/40" : ""}`}
                    onClick={() => navigate(`/support-agent/tickets/${ticket._id}`)}
                  >
                    <td className="px-3 py-2 font-mono text-[10px] text-stone-600">{ticket.ticketNumber || ticket._id?.slice(-6)}
                      {ticket.orderCode ? <div className="text-stone-400">{ticket.orderCode}</div> : null}</td>
                    <td className="max-w-[260px] px-3 py-2">
                      <div className="flex items-center gap-1 font-medium text-stone-900">
                        {ticket.slaBreachedAt ? <AlertTriangle size={12} className="shrink-0 text-red-600" /> : null}
                        <span className="truncate">{ticket.subject || "—"}</span>
                        {ticket.customerOpenChats > 1 ? (
                          <span className="shrink-0 rounded-full bg-amber-100 px-1.5 text-[9px] font-medium text-amber-900">
                            {ticket.customerOpenChats} open chats
                          </span>
                        ) : null}
                        {unread ? (
                          <span className="shrink-0 rounded-full bg-brand-600 px-1.5 text-[9px] text-white">{ticket.unreadAgentCount}</span>
                        ) : null}
                      </div>
                      {ticket.lastMessage ? <div className="truncate text-[10px] text-stone-400">{ticket.lastMessage}</div> : null}
                    </td>
                    <td className="px-3 py-2 text-stone-600">{who.name || who.phone || "—"}</td>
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
                    <td className="px-3 py-2 text-stone-500">{formatDt(ticket.lastMessageAt || ticket.updatedAt)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {!currentTab.all && (
        <div className="flex items-center justify-between text-[11px] text-stone-500">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button type="button" className={btnSecondary} disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </button>
            <button type="button" className={btnSecondary} disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
