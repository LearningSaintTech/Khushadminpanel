import { useCallback, useEffect, useState } from "react";
import { getDashboardToday } from "../../apis/Dashboardapi";
import { extractCommunityList, unwrapCommunityData } from "../community/communityShared";
import { listCommunityProjects, listCommunityReports } from "../../apis/Communityapi";

const EVERY_MS = 3 * 60_000;
const SLICE = 50;

/** Community requests live in another service that gives no totals: up to 50 are counted, then "50+". */
async function community(load, type, read) {
  try {
    const res = await load;
    const data = unwrapCommunityData(res);
    const rows = extractCommunityList(res, ["reports"]).map((row) => ({ type, id: row._id || row.id, since: row.createdAt, ...read(row) })).sort((a, b) => new Date(a.since) - new Date(b.since));
    const more = Boolean(data.nextCursor);
    return { n: rows.length, more, since: more ? null : rows[0]?.since || null, first: more ? [] : rows.slice(0, 8) };
  } catch {
    return null;
  }
}

/** Loads the dashboard and keeps it fresh while the page is in front. */
export function useDashboard(withCommunity) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [extra, setExtra] = useState({});
  const [round, setRound] = useState(0);
  const [asked, setAsked] = useState(0);
  const reload = useCallback(() => setAsked((n) => n + 1), []);

  useEffect(() => {
    let live = true;
    let last = 0;
    const load = () => {
      last = Date.now();
      getDashboardToday().then(
        (res) => {
          if (!live) return;
          setData(res.data);
          setError("");
        },
        (e) => live && setError(e?.message || "The dashboard could not be loaded."),
      );
      if (!withCommunity) return;
      Promise.all([
        community(listCommunityProjects({ status: "pending", limit: SLICE }), "projects", (r) => ({ title: r.title || r.name || "Project", who: "" })),
        community(listCommunityReports({ status: "open", limit: SLICE }), "reports", (r) => ({ title: `Report: ${String(r.reason || "no reason").replace(/_/g, " ")}`, who: "" })),
      ]).then(([projects, reports]) => live && setExtra({ projects, reports }));
    };
    load();
    const refresh = () => {
      if (!document.hidden && Date.now() - last > EVERY_MS - 1000) {
        load();
        setRound((n) => n + 1);
      }
    };
    const timer = setInterval(refresh, EVERY_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      live = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [withCommunity, asked]);

  if (!data) return { data: null, error, round, reload };
  const approvals = withCommunity ? { ...data.approvals, ...extra } : data.approvals;
  const first = [...data.first, ...Object.values(extra).flatMap((a) => a?.first || [])].sort((a, b) => new Date(a.since) - new Date(b.since)).slice(0, 8);
  return { data: { ...data, approvals, first }, error, round, reload };
}
