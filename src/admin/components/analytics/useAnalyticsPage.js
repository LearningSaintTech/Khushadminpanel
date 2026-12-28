import { useEffect, useState } from "react";
import { getAnalyticsPage } from "../../apis/analyticsApi";
import { METRICS } from "./analyticsGuide";

const NAMES = Object.keys(METRICS);

/** The server leaves out counts that are 0 and sends null when a number cannot be worked out. */
function complete(data, channel) {
  const fill = (row) => {
    if (!row) return row;
    const full = { ...row };
    for (const name of NAMES) if (full[name] === undefined) full[name] = 0;
    if (channel !== "all") Object.assign(full, { adSpend: null, adShare: null }); // ads are not split by website and app
    return full;
  };
  const series = (s) => s && { ...s, points: s.points.map(fill) };
  return { ...data, totals: fill(data.totals), before: fill(data.before), series: series(data.series), seriesBefore: series(data.seriesBefore) };
}

/**
 * Loads one page. While new numbers load the old ones stay (`stale`), so nothing jumps.
 * When the server is still counting today, it asks once more a few seconds later.
 */
export function useAnalyticsPage(page, { from, to, channel, compare }) {
  const key = [page, from, to, channel, compare].join("|");
  const [state, setState] = useState({ key: "", page: "", data: null, error: "" });
  const [round, setRound] = useState(0);

  useEffect(() => {
    let live = true;
    let timer;
    const load = (again) =>
      getAnalyticsPage(page, { from, to, channel, compare }).then(
        (res) => {
          if (!live) return;
          if (!res?.success) throw new Error(res?.message);
          setState({ key, page, data: complete(res.data, channel), error: "" });
          if (res.data.updating && again > 0) timer = setTimeout(() => load(again - 1).catch(() => {}), 5000);
        },
      ).catch((error) => {
        if (live) setState((old) => ({ ...old, key, page, data: old.page === page ? old.data : null, error: error?.message || "The numbers could not be loaded." }));
      });
    load(2);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [key, page, from, to, channel, compare, round]);

  return {
    data: state.page === page ? state.data : null,
    error: state.key === key ? state.error : "",
    stale: state.key !== key,
    retry: () => setRound((n) => n + 1),
  };
}
