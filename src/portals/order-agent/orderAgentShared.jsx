import { formatStatusDisplayLabel } from "./list/statusDisplayLabels";
import { normalizeStatusToken } from "../../shared/lib/normalizeStatusToken";
import { getOriginalConsole } from "../../shared/lib/configureConsole.js";
import logger from "../../shared/lib/logger.js";

/** Sidebar / analytics verbose logs — non-prod only. */
const isOrderAgentDebugEnabled = logger.isDebugOrderAgent();

export function logOrderAgentDebug(event, payload) {
  if (!isOrderAgentDebugEnabled) return;

  const out = getOriginalConsole();
  out.log(`[order-agent][sidebar-analytics] ${event}`);

  if (payload?.data?.orders?.counts) {
    const { view, data } = payload;
    out.log(`  view: ${view ?? payload.countsView ?? "—"}`);
    const sections = [
      ["ORDERS", data.orders],
      ["EXCHANGE", data.exchange],
      ["RETURNS", data.returns],
    ];
    for (const [name, section] of sections) {
      out.log(`  ── ${name} (total ${section?.total ?? 0}) ──`);
      out.table(
        [...(section?.counts || [])].sort((a, b) => (b.count ?? 0) - (a.count ?? 0)),
      );
    }
    if (data.shippingProviders?.counts?.length) {
      out.log("  ── SHIPPING PROVIDERS ──");
      out.table(data.shippingProviders.counts);
    }
    if (data.stale) {
      out.log(`  stale: ${data.stale.count} (>${data.stale.thresholdHours}h)`);
    }
    return;
  }

  if (payload?.statusCounts) {
    out.log(`  view: ${payload.view}, countsView: ${payload.countsView}`);
    for (const section of ["orders", "exchange", "returns"]) {
      const rows = Object.entries(payload.statusCounts[section] || {}).map(([status, count]) => ({
        status,
        count,
      }));
      if (!rows.length) continue;
      out.log(`  ── ${section.toUpperCase()} ──`);
      out.table(rows.sort((a, b) => b.count - a.count));
    }
    out.log("  sectionTotals:", payload.sectionTotals);
    out.log("  staleCount:", payload.staleCount);
    return;
  }

  out.log(payload);
}

const STATUS_TONES = {
  CREATED: "bg-slate-100 text-slate-800 ring-1 ring-slate-300",
  CONFIRMED: "bg-blue-100 text-blue-800",
  STITCHING: "bg-violet-100 text-violet-900 ring-2 ring-violet-400",
  PROCESSING: "bg-amber-100 text-amber-900",
  SHIPPED: "bg-indigo-100 text-indigo-800",
  OUT_FOR_DELIVERY: "bg-violet-100 text-violet-800",
  DELIVERED: "bg-emerald-100 text-emerald-800",
  CANCELLED: "bg-stone-200 text-stone-700",
  MIXED: "bg-fuchsia-100 text-fuchsia-800",
  OTHER: "bg-slate-200 text-slate-800",
  EXCHANGE_REQUESTED: "bg-sky-100 text-sky-800",
  EXCHANGE_COMPLETED: "bg-emerald-100 text-emerald-800",
  RETURN_REQUESTED: "bg-orange-100 text-orange-800",
  REFUNDED: "bg-emerald-100 text-emerald-800",
  returnRejected: "bg-red-100 text-red-800",
};

export function StatusBadge({ status }) {
  const raw = String(status || "");
  const s = normalizeStatusToken(raw) || raw;
  const tone =
    STATUS_TONES[s] ||
    STATUS_TONES[raw] ||
    STATUS_TONES[raw.toUpperCase()] ||
    (s.startsWith("EXCHANGE_") || s.startsWith("exchange")
      ? "bg-sky-50 text-sky-800"
      : s.startsWith("RETURN") || s.includes("return") || /^pickup|^refund|^quality|^receivedAt/i.test(s)
        ? "bg-orange-50 text-orange-800"
        : "bg-stone-100 text-stone-600");
  const label =
    s === "MIXED"
      ? "Mixed"
      : s === "OTHER"
        ? "Other"
        : formatStatusDisplayLabel(s, s);
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-[12px] font-semibold tracking-wide ${tone}`}
    >
      {label || "—"}
    </span>
  );
}

