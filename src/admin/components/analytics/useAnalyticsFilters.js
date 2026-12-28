import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

const KEEP = "khush-analytics-filters";
const NAMES = ["range", "from", "to", "channel", "compare"];
const DAY_MS = 86_400_000;

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const add = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10);

/** "Last … days" end yesterday, so a day that is still running never pulls the numbers down. */
export const RANGES = [
  { id: "today", label: "Today", days: () => [today(), today()] },
  { id: "yesterday", label: "Yesterday", days: () => [add(today(), -1), add(today(), -1)] },
  { id: "7d", label: "Last 7 days", days: () => [add(today(), -7), add(today(), -1)] },
  { id: "30d", label: "Last 30 days", days: () => [add(today(), -30), add(today(), -1)] },
  { id: "90d", label: "Last 90 days", days: () => [add(today(), -90), add(today(), -1)] },
  { id: "month", label: "This month", days: () => [`${today().slice(0, 7)}-01`, today()] },
  { id: "lastMonth", label: "Last month", days: () => { const end = add(`${today().slice(0, 7)}-01`, -1); return [`${end.slice(0, 7)}-01`, end]; } },
  { id: "year", label: "Last 12 months", days: () => [add(today(), -365), add(today(), -1)] },
];
export const CHANNEL_OPTIONS = [
  { id: "all", label: "Website and apps" },
  { id: "website", label: "Website" },
  { id: "app", label: "Both apps" },
  { id: "android", label: "Android app" },
  { id: "ios", label: "iPhone app" },
];
export const COMPARE_OPTIONS = [
  { id: "previous", label: "The days before" },
  { id: "year", label: "Same days last year" },
  { id: "none", label: "Nothing" },
];

const kept = () => {
  try {
    return new URLSearchParams(sessionStorage.getItem(KEEP) || "");
  } catch {
    return new URLSearchParams();
  }
};

/** The chosen days and filters. They are in the address, and stay the same from tab to tab. */
export function useAnalyticsFilters() {
  const [params, setParams] = useSearchParams();
  const text = params.toString();

  const filters = useMemo(() => {
    const own = new URLSearchParams(text);
    const source = NAMES.some((name) => own.has(name)) ? own : kept();
    const pick = (name, allowed, none) => (allowed.some((o) => o.id === source.get(name)) ? source.get(name) : none);
    const [from, to] = [source.get("from"), source.get("to")];
    const custom = source.get("range") === "custom" && from && to;
    const range = custom ? "custom" : pick("range", RANGES, "30d");
    const [first, last] = custom ? [from, to] : RANGES.find((r) => r.id === range).days();
    return { range, from: first, to: last, channel: pick("channel", CHANNEL_OPTIONS, "all"), compare: pick("compare", COMPARE_OPTIONS, "previous") };
  }, [text]);

  const change = useCallback(
    (values) => {
      const next = { ...filters, ...values };
      const out = new URLSearchParams({ range: next.range, channel: next.channel, compare: next.compare });
      if (next.range === "custom") {
        out.set("from", next.from);
        out.set("to", next.to);
      }
      try {
        sessionStorage.setItem(KEEP, out.toString());
      } catch {
        /* the address still has them */
      }
      setParams(out, { replace: true });
    },
    [filters, setParams],
  );
  return [filters, change];
}
