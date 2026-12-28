import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { RefreshCw, Shuffle } from "lucide-react";
import { getSupportMetrics, routeSupportQueue } from "../tickets/supportTicketsApi";
import { tableScrollShell, thClass } from "../../../../../shared/lib/classNames";
import { BarButton, ListBar, ListError, TableMessage } from "../../../../../shared/ui/ListBar";
import { Card, NumberCards } from "../../../../../shared/ui/NumberCards";
import { tableHeadClass } from "../../../../../shared/ui/styles";
import { Badge } from "../../../../../shared/ui/ui";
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

const words = (value) => {
  const text = String(value).replace(/_/g, " ").toLowerCase();
  return text[0].toUpperCase() + text.slice(1);
};
const weekAgo = () => isoDay(new Date(Date.now() - 6 * 864e5));

function Breakdown({ title, data }) {
  const rows = Object.entries(data || {}).sort((a, b) => b[1] - a[1]);
  const total = rows.reduce((a, [, n]) => a + n, 0) || 1;
  return (
    <Card title={title}>
      {rows.length === 0 ? (
        <p className="text-[12px] text-stone-500">Nothing in these days.</p>
      ) : (
        <ul className="space-y-1.5">
          {rows.map(([k, n]) => (
            <li key={k} className="text-[12px]">
              <div className="flex justify-between text-stone-700">
                <span>{words(k)}</span>
                <span className="tabular-nums">{n}</span>
              </div>
              <div className="mt-0.5 h-1.5 rounded-full bg-canvas-muted">
                <div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${(n / total) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function SupportMetricsPage() {
  const [{ from, to }, setDates] = useState(() => ({ from: weekAgo(), to: isoDay(new Date()) }));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [routing, setRouting] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      // `to` is inclusive: send end of that day.
      const res = await getSupportMetrics({ from: `${from}T00:00:00`, to: `${to}T23:59:59` });
      setData(unwrapData(res));
      setError("");
    } catch (err) {
      setError(err?.message || "Failed to load metrics");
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
      toast.success(n ? `${n} waiting ${n === 1 ? "chat" : "chats"} given to agents` : "No agent is free right now. The chats stay in the queue.");
      load();
    } catch (err) {
      toast.error(err?.message || "Could not give out the chats");
    } finally {
      setRouting(false);
    }
  };

  const tot = data?.totals || {};
  const live = data?.live || {};

  return (
    <div className="space-y-2.5 text-stone-900">
      <ListBar
        title="Support metrics"
        fields={[
          { key: "from", label: "From", type: "date", value: from, none: weekAgo() },
          { key: "to", label: "To", type: "date", value: to, none: isoDay(new Date()) },
        ]}
        onApply={(values) =>
          setDates((prev) => {
            const next = { from: values.from || prev.from, to: values.to || prev.to };
            return next.from > next.to ? { from: next.to, to: next.from } : next;
          })
        }
      >
        <BarButton icon={Shuffle} disabled={routing || !data} onClick={routeNow}>{routing ? "Giving out…" : "Give waiting chats to agents"}</BarButton>
        <BarButton icon={RefreshCw} onClick={load} disabled={loading} aria-label="Refresh" title="Refresh" />
      </ListBar>
      <ListError>{error}</ListError>

      <NumberCards
        loading={!data && loading}
        items={[
          { label: "Waiting now", value: fmt(live.waitingInQueue), note: "Right now" },
          { label: "Agents online", value: fmt(live.agentsOnline), note: `${fmt(live.agentsAway)} away` },
          { label: "Chats", value: fmt(tot.conversations), note: "In these days" },
          { label: "Answered by AI", value: fmt(tot.aiHandled), note: tot.aiResolvedPct != null ? `${tot.aiResolvedPct}% solved by AI` : "—" },
          { label: "Handed to people", value: fmt(tot.handedOff), note: tot.handoffPct != null ? `${tot.handoffPct}% of AI chats` : "—" },
        ]}
      />
      <NumberCards
        loading={!data && loading}
        items={[
          { label: "First reply", value: mins(tot.medianFirstReplyMin), note: "Usual wait" },
          { label: "Time to solve", value: mins(tot.medianResolutionMin), note: "Usual time" },
          { label: "Late replies", value: fmt(tot.slaBreaches), note: tot.slaBreachPct != null ? `${tot.slaBreachPct}% of chats` : "—" },
          { label: "Opened again", value: fmt(tot.reopenPct, "%"), note: "Of solved chats" },
          { label: "Customer rating", value: tot.csatAvg != null ? `${tot.csatAvg} ★` : "—", note: tot.csatCount ? `${tot.csatCount} ratings` : "No ratings yet" },
        ]}
      />

      <div className="grid gap-2.5 md:grid-cols-3">
        <Breakdown title="By channel" data={tot.byChannel} />
        <Breakdown title="By status" data={tot.byStatus} />
        <Card title="Refund requests">
          {!data?.refunds?.length ? (
            <p className="text-[12px] text-stone-500">None in these days.</p>
          ) : (
            <ul className="divide-y divide-line text-[12px]">
              {data.refunds.map((r) => (
                <li key={r.status} className="flex gap-3 py-1.5">
                  <span className="mr-auto text-stone-700">{words(r.status)}</span>
                  <span className="tabular-nums">{r.count}</span>
                  <span className="w-20 text-right tabular-nums text-stone-600">₹{Number(r.amount || 0).toLocaleString("en-IN")}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className={tableScrollShell}>
        <table className="w-full min-w-[760px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Agent</th>
              <th className={thClass}>Now</th>
              {["Open now", "Handled", "Solved", "Late replies", "First reply", "Rating"].map((name) => <th key={name} className={`${thClass} text-right`}>{name}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {!data?.agents?.length ? (
              <TableMessage columns={8} loading={loading}>No agent worked on chats in these days.</TableMessage>
            ) : (
              data.agents.map((a) => (
                <tr key={a.agentId}>
                  <td className="font-medium text-stone-900">{a.name}</td>
                  <td>{a.online ? <Badge tone={a.away ? "warning" : "success"}>{a.away ? "Away" : "Online"}</Badge> : <Badge>Offline</Badge>}</td>
                  <td className="text-right tabular-nums">{a.openNow}</td>
                  <td className="text-right tabular-nums">{a.handled}</td>
                  <td className="text-right tabular-nums">{a.resolved}</td>
                  <td className={`text-right tabular-nums ${a.slaBreaches ? "text-danger" : ""}`}>{a.slaBreaches}</td>
                  <td className="text-right">{mins(a.medianFirstReplyMin)}</td>
                  <td className="text-right">{a.csat != null ? `${a.csat} ★` : "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
