import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Loader2 } from "lucide-react";
import { useAdminPanelBasePath } from "../../../context/AdminPanelBasePathContext";
import { getCommunityOverview, listAdminCommunityUsers } from "../../apis/Communityapi";
import { getCommunityOrderSummary } from "../../apis/CommunityOrdersapi";
import {
  StatCard,
  authorLabel,
  communityPageMeta,
  fmtInr,
  statusPill,
  tableHeadClass,
  tableScrollShell,
  thClass,
  unwrapCommunityData,
} from "./communityShared";

const CommunityHub = () => {
  const basePath = useAdminPanelBasePath();
  const ap = (suffix) =>
    `${basePath}/${String(suffix || "").replace(/^\/+/, "")}`.replace(/\/+/g, "/");

  const [overview, setOverview] = useState(null);
  const [summary, setSummary] = useState(null);
  const [activeUserCount, setActiveUserCount] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, sumRes, usersRes] = await Promise.all([
        getCommunityOverview(),
        getCommunityOrderSummary({ top: 5 }).catch(() => null),
        listAdminCommunityUsers({ page: 1, limit: 1, active: "true" }).catch(() => null),
      ]);
      const ov = unwrapCommunityData(ovRes);
      setOverview(ov);
      setSummary(sumRes ? unwrapCommunityData(sumRes) : null);
      const rawCount = ov?.activeCommunityUsers;
      const fromOverview = rawCount == null || rawCount === "" ? null : Number(rawCount);
      const fromList = usersRes ? communityPageMeta(usersRes).total : null;
      setActiveUserCount(Number.isFinite(fromOverview) ? fromOverview : fromList);
    } catch (err) {
      toast.error(err?.message || "Failed to load community overview");
      setOverview(null);
      setActiveUserCount(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const byStatus = overview?.content?.byStatus || {};
  const totals = summary?.totals;

  return (
    <div className="text-stone-900">
      <h1 className="sr-only">Community overview</h1>

      {overview?.salesUnavailable ? (
        <p className="mb-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[12px] text-amber-800">
          Sales figures are unavailable right now. Content counts are still live.
        </p>
      ) : null}

      <div className="mb-2 grid grid-cols-2 gap-2 lg:grid-cols-4 xl:grid-cols-7">
        <Link to={ap("community/users?active=true")}>
          <StatCard
            label="Active users"
            value={activeUserCount ?? "—"}
            sub="Profile not deleted"
            accent="brand"
          />
        </Link>
        <Link to={ap("community/content?status=published")}>
          <StatCard label="Published" value={byStatus.published ?? "—"} sub="Posts and reels" accent="success" />
        </Link>
        <Link to={ap("community/content?status=hidden")}>
          <StatCard label="Hidden" value={byStatus.hidden ?? "—"} sub="Posts and reels" accent="amber" />
        </Link>
        <Link to={ap("community/content?status=removed")}>
          <StatCard label="Removed" value={byStatus.removed ?? "—"} sub="Soft delete" />
        </Link>
        <Link to={ap("community/reports")}>
          <StatCard label="Open reports" value={overview?.openReports?.total ?? "—"} sub="Waiting for review" accent="amber" />
        </Link>
        <Link to={ap("community/orders")}>
          <StatCard label="Orders" value={totals?.orders ?? "—"} sub="From posts and reels" accent="brand" />
        </Link>
        <Link to={ap("community/orders")} className="col-span-2 xl:col-span-1">
          <StatCard
            label="Net revenue"
            value={totals ? fmtInr(totals.netRevenue) : "—"}
            sub="After cancels, returns"
            accent="violet"
          />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
        <div className={tableScrollShell}>
          <table className="min-w-full text-left text-[12px]">
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Source</th>
                <th className={thClass}>Posts</th>
                <th className={thClass}> </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={3} className="px-3 py-8 text-center text-stone-500">
                    <Loader2 className="mx-auto h-4 w-4 animate-spin text-brand-600" />
                  </td>
                </tr>
              ) : (overview?.bySource || []).length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-3 py-8 text-center text-stone-500">No sources yet</td>
                </tr>
              ) : (
                overview.bySource.map((row) => (
                  <tr key={String(row.sourceId || row.name)} className="border-b border-border/70">
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-stone-800">{row.name}</span>
                        {row.isActive === false ? <span className={`${statusPill("inactive")} -my-1`}>Inactive</span> : null}
                      </div>
                    </td>
                    <td className="px-3 py-2">{row.count}</td>
                    <td className="px-3 py-2 text-right">
                      {row.sourceId ? (
                        <Link className="font-medium text-brand-700 hover:underline" to={ap(`community/content?sourceId=${row.sourceId}`)}>
                          View
                        </Link>
                      ) : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className={tableScrollShell}>
          <table className="min-w-full text-left text-[12px]">
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Top creator</th>
                <th className={thClass}>Net sales</th>
                <th className={thClass}>Likes</th>
                <th className={thClass}>Views</th>
                <th className={thClass}>Average per post</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-3 py-8 text-center text-stone-500">
                    <Loader2 className="mx-auto h-4 w-4 animate-spin text-brand-600" />
                  </td>
                </tr>
              ) : (overview?.topCreators || []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-8 text-center text-stone-500">No published creators yet</td>
                </tr>
              ) : (
                overview.topCreators.map((row) => (
                  <tr key={row.userId} className="border-b border-border/70">
                    <td className="px-3 py-2">
                      <Link className="font-medium text-brand-700 hover:underline" to={ap(`community/users?id=${row.userId}`)}>
                        {authorLabel(row.user, row.userId)}
                      </Link>
                    </td>
                    <td className="px-3 py-2">
                      {overview.salesUnavailable ? "—" : fmtInr(row.sales?.netRevenue)}
                    </td>
                    <td className="px-3 py-2">{row.likes}</td>
                    <td className="px-3 py-2">{row.views}</td>
                    <td className="px-3 py-2">{row.avg ?? 0}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default CommunityHub;
