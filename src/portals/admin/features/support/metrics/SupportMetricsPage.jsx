import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { BarChart3, RefreshCw, Shuffle } from "lucide-react";
import { getSupportMetrics, routeSupportQueue } from "../tickets/supportTicketsApi";
import { LoadingBlock, PageToolbar, inputClass } from "../../notifications/notificationsShared";
import { btnOutline, btnPrimary } from "../../../../../shared/ui/styles";
import { tableScrollShell } from "../../../../../shared/lib/classNames";
import { unwrapData } from "../../../../../shared/support/supportShared";
import { useSupportSocket } from "../../../../../shared/support/desk/useSupportSocket";

const isoDay = (d) => d.toISOString().slice(0, 10);
const fmt = (v, suffix = "") => (v == null || Number.isNaN(Number(v)) ? "—" : `${Number(v).toLocaleString("en-IN")}${suffix}`);
const mins = (m) => {
  if (m == null) return "—";
  if (m < 60) return `${Math.round(m)} min`;
  if (m < 60 * 48) return `${(m / 60).toFixed(1)} h`;
  return `${(m / 1440).toFixed(1)} d`;
};

function Tile({ label, value, hint, tone = "text-stone-900" }) {
  return (
    <div className="rounded-xl border border-border bg-white p-3 shadow-sm">
      <p className="text-[12px] font-semibold uppercase tracking-wide text-stone-500">{label}</p>
      <p className={`mt-1 text-xl font-bold tabular-nums ${tone}`}>{value}</p>
      {hint ? <p className="mt-0.5 text-[12px] text-stone-400">{hint}</p> : null}
    </div>
  );
}

function Breakdown({ title, data }) {
  const rows = Object.entries(data || {}).sort((a, b) => b[1] - a[1]);
  const total = rows.reduce((a, [, n]) => a + n, 0) || 1;
  return (
    <div className="rounded-xl border border-border bg-white p-3 shadow-sm">
      <p className="text-[12px] font-semibold uppercase tracking-wide text-stone-500">{title}</p>
      {rows.length === 0 ? (
        <p className="mt-2 text-[12px] text-stone-400">No data</p>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {rows.map(([k, n]) => (
            <li key={k} className="text-[12px]">
              <div className="flex justify-between text-stone-700">
                <span>{k.replace(/_/g, " ").toLowerCase()}</span>
                <span className="tabular-nums">{n}</span>
              </div>
              <div className="mt-0.5 h-1.5 rounded-full bg-canvas-muted">
                <div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${(n / total) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function SupportMetricsPage() {
  const [from, setFrom] = useState(() => isoDay(new Date(Date.now() - 6 * 864e5)));
  const [to, setTo] = useState(() => isoDay(new Date()));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [routing, setRouting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      // `to` is inclusive: send end of that day.
      const res = await getSupportMetrics({ from: `${from}T00:00:00`, to: `${to}T23:59:59` });
      setData(unwrapData(res));
    } catch (err) {
      toast.error(err?.message || "Failed to load metrics");
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  // Live strip: refresh when queue / presence changes (debounced).
  const t = useRef(null);
  const loadRef = useRef(load);
  loadRef.current = load;
  const soon = () => {
    clearTimeout(t.current);
    t.current = setTimeout(() => loadRef.current(), 2000);
  };
  useEffect(() => () => clearTimeout(t.current), []);
  useSupportSocket({ handlers: { "queue:changed": soon, "agent:presence": soon, "ticket:new": soon } });

  const routeNow = async () => {
    setRouting(true);
    try {
      const res = await routeSupportQueue();
      const n = unwrapData(res)?.assigned ?? 0;
      toast.success(n ? `${n} waiting chat(s) given to agents` : "No agent free right now — chats stay in the queue");
      load();
    } catch (err) {
      toast.error(err?.message || "Routing failed");
    } finally {
      setRouting(false);
    }
  };

  const tot = data?.totals || {};
  const live = data?.live || {};

  return (
    <div className="space-y-3">
      <PageToolbar icon={BarChart3} title="Support metrics" subtitle="Conversations created in the chosen dates, plus the live queue">
        <input type="date" className={inputClass} value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
        <span className="text-[12px] text-stone-400">to</span>
        <input type="date" className={inputClass} value={to} min={from} onChange={(e) => setTo(e.target.value)} />
        <button type="button" className={`${btnOutline} flex items-center gap-1`} onClick={load} disabled={loading}>
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </PageToolbar>

      {!data ? (
        <LoadingBlock />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-white p-3 shadow-sm">
            <span className="text-[12px] font-semibold uppercase tracking-wide text-stone-500">Live</span>
            <span className="text-[12px]">
              <b className={live.waitingInQueue ? "text-amber-700" : "text-stone-900"}>{fmt(live.waitingInQueue)}</b> waiting
            </span>
            <span className="text-[12px]">
              <b className="text-emerald-700">{fmt(live.agentsOnline)}</b> agents online
            </span>
            <span className="text-[12px]">
              <b className="text-stone-600">{fmt(live.agentsAway)}</b> away
            </span>
            <button type="button" className={`${btnPrimary} ml-auto flex items-center gap-1`} disabled={routing} onClick={routeNow}>
              <Shuffle size={13} /> {routing ? "Routing…" : "Route queue now"}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
            <Tile label="Conversations" value={fmt(tot.conversations)} />
            <Tile label="AI handled" value={fmt(tot.aiHandled)} hint={tot.aiResolvedPct != null ? `${tot.aiResolvedPct}% solved by AI` : null} />
            <Tile label="Handed to people" value={fmt(tot.handedOff)} hint={tot.handoffPct != null ? `${tot.handoffPct}% of AI chats` : null} />
            <Tile label="First reply (median)" value={mins(tot.medianFirstReplyMin)} />
            <Tile label="Resolution (median)" value={mins(tot.medianResolutionMin)} />
            <Tile
              label="Missed deadlines"
              value={fmt(tot.slaBreaches)}
              hint={tot.slaBreachPct != null ? `${tot.slaBreachPct}% of chats` : null}
              tone={tot.slaBreaches ? "text-red-700" : "text-stone-900"}
            />
            <Tile label="Reopened" value={tot.reopenPct != null ? `${tot.reopenPct}%` : "—"} />
            <Tile label="Customer rating" value={tot.csatAvg != null ? `${tot.csatAvg} ★` : "—"} hint={tot.csatCount ? `${tot.csatCount} ratings` : "No ratings yet"} />
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <Breakdown title="By channel" data={tot.byChannel} />
            <Breakdown title="By status" data={tot.byStatus} />
            <div className="rounded-xl border border-border bg-white p-3 shadow-sm">
              <p className="text-[12px] font-semibold uppercase tracking-wide text-stone-500">Refund requests</p>
              {(data.refunds || []).length === 0 ? (
                <p className="mt-2 text-[12px] text-stone-400">None in this period</p>
              ) : (
                <table className="mt-2 w-full text-[12px]">
                  <tbody>
                    {data.refunds.map((r) => (
                      <tr key={r.status} className="border-b border-border last:border-0">
                        <td className="py-1 text-stone-700">{String(r.status).replace(/_/g, " ").toLowerCase()}</td>
                        <td className="py-1 text-right tabular-nums">{r.count}</td>
                        <td className="py-1 text-right tabular-nums text-stone-500">₹{Number(r.amount || 0).toLocaleString("en-IN")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          <div className={tableScrollShell}>
            <table className="min-w-full text-left text-[12px]">
              <thead className="sticky top-0 bg-canvas-muted text-[12px] font-semibold uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-3 py-2">Agent</th>
                  <th className="px-3 py-2">Now</th>
                  <th className="px-3 py-2 text-right">Open now</th>
                  <th className="px-3 py-2 text-right">Handled</th>
                  <th className="px-3 py-2 text-right">Resolved</th>
                  <th className="px-3 py-2 text-right">Missed deadlines</th>
                  <th className="px-3 py-2 text-right">First reply</th>
                  <th className="px-3 py-2 text-right">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(data.agents || []).length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-3 py-6 text-center text-stone-400">
                      No agent activity in this period
                    </td>
                  </tr>
                ) : (
                  data.agents.map((a) => (
                    <tr key={a.agentId}>
                      <td className="px-3 py-2 font-medium text-stone-900">{a.name}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold ${
                            a.online ? (a.away ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-700") : "bg-stone-100 text-stone-500"
                          }`}
                        >
                          {a.online ? (a.away ? "Away" : "Online") : "Offline"}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">{a.openNow}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{a.handled}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{a.resolved}</td>
                      <td className={`px-3 py-2 text-right tabular-nums ${a.slaBreaches ? "text-red-700" : ""}`}>{a.slaBreaches}</td>
                      <td className="px-3 py-2 text-right">{mins(a.medianFirstReplyMin)}</td>
                      <td className="px-3 py-2 text-right">{a.csat != null ? `${a.csat} ★` : "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
