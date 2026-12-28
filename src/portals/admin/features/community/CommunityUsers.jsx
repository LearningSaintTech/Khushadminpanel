import { Link } from "react-router-dom";
import { getAdminCommunityUser, listAdminCommunityUsers } from "./communityApi";
import { PaginationBar } from "../notifications/notificationsShared";
import { authorLabel, communityPageMeta, fmtInr, unwrapCommunityData } from "./communityShared";
import { btnOutline, tableHeadClass } from "../../../../shared/ui/styles";
import { formatDateTime as fmtDate } from "../../../../shared/lib/formatDate";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { Facts, RecordPage, RecordSection, Status } from "./communityUi";
import { ListBar, TableMessage } from "../../../../shared/ui/ListBar";
import { useList, usePanelPath, useRecord, useUrlFilters } from "./communityHooks";

const PAGE_SIZE = 50;
const SORTS = [
  { id: "", label: "Newest" },
  { id: "content", label: "Most content" },
  { id: "likes", label: "Most likes" },
  { id: "views", label: "Most views" },
  { id: "removed", label: "Most removed" },
];
const PROFILES = [
  { id: "", label: "All profiles" },
  { id: "true", label: "Active only" },
];
const REMOVED = [
  { id: "", label: "Any" },
  { id: "true", label: "Has removed content" },
];

const rowUserId = (row) =>
  String(row?.userId || row?.user?.userId || row?._id || row?.id || row?.user?._id || row?.user?.id || "");
const rowUsername = (row) =>
  row?.username || row?.user?.username || row?.usernameArchive || row?.user?.usernameArchive || "";

const fetchList = async (query) => {
  const meta = communityPageMeta(await listAdminCommunityUsers(query));
  return { ...meta, items: meta.items.filter(Boolean) };
};
const fetchRecord = async (id) => unwrapCommunityData(await getAdminCommunityUser(id));

function UserRecord({ id, onClose }) {
  const ap = usePanelPath();
  const { record, loading, error } = useRecord(id, fetchRecord);
  const user = record?.user;
  const stats = record?.stats || {};
  const history = (record?.moderationHistory || []).slice(0, 12);
  return (
    <RecordPage
      title="User"
      detail={user ? authorLabel(user, id) : undefined}
      loading={loading}
      error={error}
      onClose={onClose}
      actions={
        <>
          <Link className={btnOutline} to={ap(`community/content?authorId=${id}`)}>See their posts</Link>
          <Link className={btnOutline} to={ap(`community/orders?contentAuthorId=${id}`)}>See their orders</Link>
        </>
      }
    >
      {record ? (
        <>
          <RecordSection title="Profile">
            <Facts
              items={[
                ["Username", user?.username ? `@${user.username}` : user?.usernameArchive ? `Released: @${user.usernameArchive}` : "—"],
                ["Email", user?.email || "—"],
                ["Phone", user?.phoneNumber ? `${user.countryCode || ""} ${user.phoneNumber}`.trim() : "—"],
                ["Role", [user?.isCreator && "Creator", user?.isDesigner && "Designer"].filter(Boolean).join(", ") || "Member"],
                record.profile?.creatorBio ? ["Bio", record.profile.creatorBio, true] : null,
              ]}
            />
          </RecordSection>
          <RecordSection title="Activity">
            <Facts
              items={[
                ["Posts", stats.posts || 0],
                ["Reels", stats.reels || 0],
                ["Projects", stats.projects || 0],
                ["Comments written", stats.commentsWritten || 0],
                ["Followers", stats.followers || 0],
                ["Following", stats.following || 0],
                ["Open reports on them", record.openReportsAgainstUser || 0],
                ["Open reports on their posts", record.openReportsOnContent || 0],
                ["Last post", fmtDate(stats.lastPostedAt)],
              ]}
            />
          </RecordSection>
          <RecordSection title="Sales from their posts">
            {record.salesUnavailable ? <p className="text-amber-800">Sales are unavailable right now.</p> : (
              <Facts
                items={[
                  ["Orders", record.sales?.orders || 0],
                  ["Gross", fmtInr(record.sales?.grossRevenue)],
                  ["Net", fmtInr(record.sales?.netRevenue)],
                  ["Delivered", fmtInr(record.sales?.deliveredRevenue)],
                ]}
              />
            )}
          </RecordSection>
          <RecordSection title="Moderation history">
            {history.length ? (
              <ul className="space-y-1.5">
                {history.map((log) => (
                  <li key={log.id} className="flex flex-wrap items-center gap-2">
                    <Status value={log.action} />
                    <span>{log.reason || "No reason"}</span>
                    <span className="text-[12px] text-stone-500">{fmtDate(log.createdAt)}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-stone-500">None</p>}
          </RecordSection>
        </>
      ) : null}
    </RecordPage>
  );
}

export default function CommunityUsers() {
  const url = useUrlFilters();
  const query = { page: url.page, limit: PAGE_SIZE, sort: url.get("sort") || "recent" };
  if (url.get("q")) query.q = url.get("q");
  if (url.get("hasRemoved") === "true") query.hasRemoved = "true";
  if (url.get("active") === "true") query.active = "true";
  const list = useList(fetchList, query);

  // `userId` is the older form of this link.
  const id = url.get("id") || url.get("userId");
  if (id) return <UserRecord key={id} id={id} onClose={url.close} />;

  return (
    <div className="text-stone-900">
      <ListBar
        title="Users"
        search={{
          value: url.get("q"),
          placeholder: "Name, username or user ID",
          onSearch: (q) => (q === url.get("q") ? list.reload() : url.apply({ q })),
        }}
        onApply={url.apply}
        fields={[
          { key: "sort", label: "Sort by", type: "select", options: SORTS, value: url.get("sort") },
          { key: "active", label: "Profiles", type: "select", options: PROFILES, value: url.get("active") },
          { key: "hasRemoved", label: "Removed content", type: "select", wide: true, options: REMOVED, value: url.get("hasRemoved") },
        ]}
      />
      {list.salesUnavailable ? <p className="text-[12px] text-amber-800">Sales are unavailable right now.</p> : null}
      <div className={tableScrollShell}>
        <table className="w-full min-w-[760px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>User</th>
              <th className={thClass}>Profile</th>
              <th className={thClass}>Content</th>
              <th className={thClass}>Hidden</th>
              <th className={thClass}>Removed</th>
              <th className={thClass}>Reports</th>
              <th className={thClass}>Net sales</th>
            </tr>
          </thead>
          <tbody>
            {list.loading || !list.items.length ? (
              <TableMessage columns={7} loading={list.loading}>{list.error || "No users match these filters"}</TableMessage>
            ) : list.items.map((row, index) => {
              const rowId = rowUserId(row);
              const username = rowUsername(row);
              return (
                <tr key={rowId || index} className="cursor-pointer border-b border-border/70" onClick={() => rowId && url.open(rowId)}>
                  <td>
                    <button type="button" className="block text-left font-medium text-stone-900 hover:underline">{authorLabel(row, rowId)}</button>
                    <p className="text-[12px] text-stone-500">{username ? `@${username}` : "No username"}</p>
                  </td>
                  <td><Status value={row.communityProfileStatus || "active"} /></td>
                  <td>{row.stats?.totalContent || 0}</td>
                  <td>{row.stats?.hiddenCount || 0}</td>
                  <td>{row.stats?.removedCount || 0}</td>
                  <td>{row.openReports || 0}</td>
                  <td>{list.salesUnavailable ? "—" : fmtInr(row.sales?.netRevenue)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <PaginationBar
        page={url.page}
        totalPages={list.totalPages}
        total={list.total}
        shown={list.items.length}
        pageSize={PAGE_SIZE}
        noun="users"
        disabled={list.loading}
        onPage={url.setPage}
      />
    </div>
  );
}
