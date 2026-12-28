import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { getMySupportTickets } from "../supportAgentApi";
import {
  ChannelBadge,
  CsatStars,
  PriorityBadge,
  TicketStatusBadge,
  customerLabel,
  unwrapData,
} from "../../../shared/support/supportShared";
import { formatDateTime as formatDt } from "../../../shared/lib/formatDate";
import { ListBar, PageBar, TableMessage } from "../../../shared/ui/ListBar";
import { Button } from "../../../shared/ui/ui";
import { CHAT_VIEWS } from "../layout/supportAgentMenu";
import { useSupportSocket } from "../../../shared/support/desk/useSupportSocket";

const PAGE_SIZE = 100; // backend max per page
const MAX_PAGES = 10;
const PAGED_SIZE = 20;

const PRIORITY_RANK = { HIGH: 0, MEDIUM: 1, LOW: 2 };

export default function TicketList() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const currentTab = CHAT_VIEWS.find((v) => v.id === searchParams.get("view")) || CHAT_VIEWS[0];
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");

  const turnRef = useRef(0);
  const fetchTickets = useCallback(
    async ({ quiet = false } = {}) => {
      const turn = ++turnRef.current;
      const late = () => turn !== turnRef.current;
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
          if (late()) return;
          // Unread first, then high priority, then oldest waiting customer message.
          all.sort(
            (a, b) =>
              (b.unreadAgentCount > 0) - (a.unreadAgentCount > 0) ||
              (PRIORITY_RANK[a.priority] ?? 1) - (PRIORITY_RANK[b.priority] ?? 1) ||
              new Date(b.lastMessageAt || b.updatedAt || 0) - new Date(a.lastMessageAt || a.updatedAt || 0)
          );
          setTickets(all);
          setTotal(all.length);
        } else {
          const data = unwrapData(
            await getMySupportTickets({ page, limit: PAGED_SIZE, status: currentTab.status || undefined })
          );
          if (late()) return;
          setTickets(data?.tickets || []);
          setTotal(data?.pagination?.total ?? (data?.pagination?.totalPages || 1) * PAGED_SIZE);
        }
        setLoadError("");
      } catch (err) {
        // A quiet refresh that fails keeps the chats already on screen.
        if (!quiet && !late()) {
          setTickets([]);
          setLoadError(err?.message || "Please check your connection.");
        }
      } finally {
        if (!late()) setLoading(false);
      }
    },
    [currentTab, page]
  );

  const [shownView, setShownView] = useState(currentTab.id);
  if (shownView !== currentTab.id) {
    setShownView(currentTab.id);
    setPage(1);
    setTickets([]);
  }

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const timer = useRef(null);
  const fetchRef = useRef(fetchTickets);
  useEffect(() => {
    fetchRef.current = fetchTickets;
  });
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

  const words = search.toLowerCase();
  const shown = words
    ? tickets.filter((t) => {
        const who = customerLabel(t);
        return [t.ticketNumber, t.orderCode, t.subject, who.name, who.phone].some((v) => String(v || "").toLowerCase().includes(words));
      })
    : tickets;

  return (
    <div>
      <ListBar
        title={`${currentTab.label} chats`}
        search={{ value: search, placeholder: currentTab.all ? "Search chat, order or customer" : "Search on this page", live: true, onSearch: setSearch }}
      />
      <div className="list-table overflow-auto">
        <table className="w-full min-w-[52rem] text-left">
          <thead>
            <tr>
              <th>Ticket</th>
              <th>Subject and last message</th>
              <th>Customer</th>
              <th>Channel</th>
              <th>Status</th>
              <th>Priority</th>
              <th>Last activity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {loading ? (
              <TableMessage columns={7} loading />
            ) : loadError ? (
              <TableMessage columns={7}>
                <div role="alert">
                  <p className="font-medium text-ink">Couldn&apos;t load your chats</p>
                  <p className="mt-1">They are still assigned to you. {loadError}</p>
                  <Button variant="secondary" size="sm" className="mt-3" onClick={() => fetchTickets()}>Retry</Button>
                </div>
              </TableMessage>
            ) : shown.length === 0 ? (
              <TableMessage columns={7}>{search ? "No chat matches." : "No chats here. New ones appear by themselves."}</TableMessage>
            ) : (
              shown.map((ticket) => {
                const who = customerLabel(ticket);
                const unread = ticket.unreadAgentCount > 0;
                return (
                  <tr
                    key={ticket._id}
                    className={`cursor-pointer ${unread ? "bg-brand-50/40" : ""}`}
                    onClick={() => navigate(`/support-agent/tickets/${ticket._id}`)}
                  >
                    <td className="font-mono text-[12px] whitespace-nowrap text-stone-600">{ticket.ticketNumber || ticket._id?.slice(-6)}
                      {ticket.orderCode ? <div className="text-stone-400">{ticket.orderCode}</div> : null}</td>
                    <td className="max-w-[260px]">
                      <div className="flex items-center gap-1 font-medium text-stone-900">
                        {ticket.slaBreachedAt ? <AlertTriangle size={12} className="shrink-0 text-red-600" /> : null}
                        <span className="truncate">{ticket.subject || "—"}</span>
                        {ticket.customerOpenChats > 1 ? (
                          <span className="shrink-0 rounded-full bg-amber-100 px-1.5 text-[12px] font-medium text-amber-900">
                            {ticket.customerOpenChats} open chats
                          </span>
                        ) : null}
                        {unread ? (
                          <span className="shrink-0 rounded-full bg-brand-700 px-1.5 text-[12px] text-white">{ticket.unreadAgentCount}</span>
                        ) : null}
                      </div>
                      {ticket.lastMessage ? <div className="truncate text-[12px] text-stone-400">{ticket.lastMessage}</div> : null}
                    </td>
                    <td className="text-stone-600">{who.name || who.phone || "—"}</td>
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
                    <td className="text-stone-500">{formatDt(ticket.lastMessageAt || ticket.updatedAt)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {currentTab.all ? (
        <div className="list-foot flex items-center text-[12px] text-muted tabular-nums">{shown.length} chat{shown.length === 1 ? "" : "s"}</div>
      ) : (
        <PageBar page={page} limit={PAGED_SIZE} total={total} noun="chats" onPage={setPage} loading={loading} />
      )}
    </div>
  );
}
