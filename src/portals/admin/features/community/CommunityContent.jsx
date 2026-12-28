import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  deleteAdminCommunityComment,
  getAdminCommunityContent,
  listAdminCommunityComments,
  listAdminCommunityContent,
  listCommunitySources,
  removeAdminCommunityContent,
  restoreAdminCommunityContent,
} from "./communityApi";
import { PaginationBar } from "../notifications/notificationsShared";
import { CheckField, Field } from "../../../../shared/ui/RecordForm";
import {
  ContentMedia,
  apiMessage,
  authorLabel,
  communityPageMeta,
  extractCommunityList,
  fmtInr,
  mediaThumb,
  shortId,
  unwrapCommunityData,
  videoMedia,
  CONTENT_TYPES as TYPES,
} from "./communityShared";
import { btnOutline, btnPrimary, tableHeadClass } from "../../../../shared/ui/styles";
import { fieldClass, tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { formatDateTime as fmtDate } from "../../../../shared/lib/formatDate";
import { Facts, Person, RecordPage, RecordSection, Status } from "./communityUi";
import { ListBar, TableMessage } from "../../../../shared/ui/ListBar";
import { useList, usePanelPath, useRecord, useUrlFilters } from "./communityHooks";

const PAGE_SIZE = 20;
const STATUSES = [
  { id: "", label: "All statuses" },
  { id: "published", label: "Published" },
  { id: "hidden", label: "Hidden" },
  { id: "removed", label: "Removed" },
  { id: "draft", label: "Draft" },
  { id: "processing", label: "Processing" },
];
const SORTS = [
  { id: "", label: "Newest" },
  { id: "oldest", label: "Oldest" },
  { id: "likes", label: "Most likes" },
  { id: "views", label: "Most views" },
  { id: "comments", label: "Most comments" },
  { id: "reports", label: "Most reports" },
  { id: "sales", label: "Most sales" },
];
const REPORTED = [
  { id: "", label: "Any" },
  { id: "true", label: "With open reports" },
];

const fetchList = async (query) => communityPageMeta(await listAdminCommunityContent(query));
const fetchRecord = async (id) => {
  const [content, comments] = await Promise.all([
    getAdminCommunityContent(id),
    listAdminCommunityComments(id, { page: 1, limit: 20 }),
  ]);
  return { ...unwrapCommunityData(content), comments: communityPageMeta(comments).items };
};

function Thumb({ row }) {
  const image = mediaThumb(row);
  const video = videoMedia(row);
  if (image) return <img src={image} alt="" className="h-9 w-9 shrink-0 rounded-md object-cover" />;
  if (video) {
    return <video src={video.url} muted playsInline preload="metadata" className="h-9 w-9 shrink-0 rounded-md bg-black object-cover" />;
  }
  return <div className="h-9 w-9 shrink-0 rounded-md bg-canvas-muted" />;
}

function ContentRecord({ id, onClose, onChanged }) {
  const ap = usePanelPath();
  const { record, loading, error, reload } = useRecord(id, fetchRecord);
  const [reason, setReason] = useState("");
  const [notify, setNotify] = useState(true);
  const [commentReason, setCommentReason] = useState("");
  const [acting, setActing] = useState(false);

  const run = async (question, action, done) => {
    if (!window.confirm(question)) return;
    setActing(true);
    try {
      await action();
      toast.success(done);
      setReason("");
      setCommentReason("");
      await reload();
      onChanged();
    } catch (err) {
      toast.error(apiMessage(err));
    } finally {
      setActing(false);
    }
  };
  const body = { reason: reason.trim(), notify };
  const told = notify ? " The author gets a notification." : "";
  const remove = () =>
    run(`Remove this ${record.type || "post"} from the app?${told}`, () => removeAdminCommunityContent(record._id, body), "Removed");
  const restore = () =>
    run(`Show this ${record.type || "post"} in the app again?${told}`, () => restoreAdminCommunityContent(record._id, body), "Restored");

  const canRestore = record && ["removed", "hidden"].includes(record.status);
  const canRemove = record && record.status !== "removed";
  const bought = new Set((record?.purchasedItemIds || []).map(String));
  const reports = (record?.reports || []).filter((r) => r.status === "open");
  const authorId = record?.authorId || record?.author?.userId;

  return (
    <RecordPage
      title={record?.type === "reel" ? "Reel" : "Post"}
      detail={record ? authorLabel(record.author, record.authorId) : undefined}
      loading={loading}
      error={error}
      busy={acting}
      onClose={onClose}
      actions={
        <>
          {canRestore ? (
            <button type="button" className={canRemove ? btnOutline : btnPrimary} disabled={acting || record.suppressedForCommunity} onClick={restore}>
              Restore
            </button>
          ) : null}
          {canRemove ? <button type="button" className={btnPrimary} disabled={acting} onClick={remove}>Remove</button> : null}
        </>
      }
    >
      {record ? (
        <>
          <RecordSection title="Details">
            <Facts
              items={[
                ["Author", <Person key="author" user={record.author || null} id={authorId} to={ap(`community/users?id=${authorId}`)} />],
                ["Status", <Status key="status" value={record.status} />],
                ["Source", record.source?.name || "No source"],
                ["Posted", fmtDate(record.createdAt)],
                ["Phone", record.author?.phoneNumber ? `${record.author.countryCode || ""} ${record.author.phoneNumber}`.trim() : "—"],
                ["Orders", record.salesUnavailable ? "Unavailable" : record.sales?.orders || 0],
                ["Net sales", record.salesUnavailable ? "Unavailable" : fmtInr(record.sales?.netRevenue)],
                ["Delivered sales", record.salesUnavailable ? "Unavailable" : fmtInr(record.sales?.deliveredRevenue)],
                ["Caption", record.caption || "No caption", true],
              ]}
            />
          </RecordSection>
          <RecordSection title="Photos and video">
            <div className="max-w-md"><ContentMedia media={record.media} /></div>
          </RecordSection>
          <RecordSection title="Tagged items">
            {(record.items || []).length ? (
              <ul className="space-y-1.5">
                {record.items.map((item) => (
                  <li key={item.itemId} className="flex items-center gap-2">
                    {item.name || shortId(item.itemId)}
                    {bought.has(String(item.itemId)) ? <Status value="available" label="Bought by the author" /> : null}
                  </li>
                ))}
              </ul>
            ) : <p className="text-stone-500">None</p>}
          </RecordSection>
          <RecordSection title="Open reports">
            {reports.length ? (
              <ul className="space-y-1.5">
                {reports.map((r) => (
                  <li key={r.id || r._id}>
                    <span className="font-medium capitalize">{r.reason}</span>
                    <span className="text-stone-500">{r.details ? `: ${r.details}` : ""}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="text-stone-500">None</p>}
          </RecordSection>
          <RecordSection title="Comments" hint="Deleting a comment is permanent and closes its open reports.">
            {record.comments.length ? (
              <>
                <input
                  className={`${fieldClass} max-w-md`}
                  value={commentReason}
                  onChange={(e) => setCommentReason(e.target.value)}
                  placeholder="Reason for deleting a comment (optional)"
                  aria-label="Reason for deleting a comment"
                />
                <ul className="divide-y divide-border">
                  {record.comments.map((c) => {
                    const commentId = c.id || c._id;
                    return (
                      <li key={commentId} className="flex items-start justify-between gap-3 py-2">
                        <div className="min-w-0">
                          <p className="break-words">{c.text}</p>
                          <p className="text-[12px] text-stone-500">
                            {authorLabel(c.user, c.userId)}, {fmtDate(c.createdAt)}
                            {c.openReports ? `, ${c.openReports} open reports` : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={acting}
                          className={`${btnOutline} text-danger`}
                          onClick={() =>
                            run(
                              "Delete this comment? This cannot be undone.",
                              () => deleteAdminCommunityComment(commentId, { reason: commentReason.trim() }),
                              "Comment deleted",
                            )
                          }
                        >
                          Delete
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : <p className="text-stone-500">None</p>}
          </RecordSection>
          <RecordSection title={canRemove ? "Remove from the app" : "Restore to the app"} hint="The record and its sales stay either way.">
            {record.suppressedForCommunity ? (
              <p className="text-amber-800">The author deleted their community profile, so this cannot be restored.</p>
            ) : null}
            <Field label="Reason">
              <textarea className={fieldClass} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
            <CheckField checked={notify} onChange={setNotify}>Notify the author</CheckField>
          </RecordSection>
        </>
      ) : null}
    </RecordPage>
  );
}

export default function CommunityContent() {
  const url = useUrlFilters();
  const [sources, setSources] = useState([]);
  const keys = ["type", "status", "sort", "q", "reported", "sourceId", "authorId", "from", "to"];
  const query = { page: url.page, limit: PAGE_SIZE };
  keys.forEach((key) => {
    if (url.get(key)) query[key] = url.get(key);
  });
  const list = useList(fetchList, query);

  useEffect(() => {
    listCommunitySources({ limit: 100 })
      .then((res) => setSources(extractCommunityList(res)))
      .catch(() => setSources([]));
  }, []);

  const id = url.get("id");
  if (id) return <ContentRecord key={id} id={id} onClose={url.close} onChanged={list.reload} />;

  const search = (q) => (q === url.get("q") ? list.reload() : url.apply({ q }));

  return (
    <div className="text-stone-900">
      <ListBar
        title="Posts and reels"
        search={{ value: url.get("q"), placeholder: "Caption, item or hashtag", onSearch: search }}
        onApply={url.apply}
        fields={[
          { key: "type", label: "Type", type: "select", options: TYPES, value: url.get("type") },
          { key: "status", label: "Status", type: "select", options: STATUSES, value: url.get("status") },
          { key: "sort", label: "Sort by", type: "select", options: SORTS, value: url.get("sort") },
          { key: "reported", label: "Reports", type: "select", options: REPORTED, value: url.get("reported") },
          {
            key: "sourceId",
            label: "Source",
            type: "select",
            wide: true,
            value: url.get("sourceId"),
            options: [{ id: "", label: "All sources" }, ...sources.map((s) => ({ id: String(s.id || s._id), label: s.name }))],
          },
          { key: "from", label: "From", type: "date", value: url.get("from") },
          { key: "to", label: "To", type: "date", value: url.get("to") },
          { key: "authorId", type: "link", value: url.get("authorId"), chip: "One creator" },
        ]}
      />
      {list.salesUnavailable ? <p className="text-[12px] text-amber-800">Sales are unavailable right now.</p> : null}
      <div className={tableScrollShell}>
        <table className="w-full min-w-[820px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Post</th>
              <th className={thClass}>Author</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Likes</th>
              <th className={thClass}>Comments</th>
              <th className={thClass}>Views</th>
              <th className={thClass}>Reports</th>
              <th className={thClass}>Net sales</th>
              <th className={thClass}>Posted</th>
            </tr>
          </thead>
          <tbody>
            {list.loading || !list.items.length ? (
              <TableMessage columns={9} loading={list.loading}>{list.error || "Nothing matches these filters"}</TableMessage>
            ) : list.items.map((row) => (
              <tr key={row._id} className="cursor-pointer border-b border-border/70" onClick={() => url.open(row._id)}>
                <td>
                  <div className="flex items-center gap-2">
                    <Thumb row={row} />
                    <div className="min-w-0">
                      <button type="button" className="block max-w-[18rem] truncate text-left font-medium text-stone-900 hover:underline">
                        {row.caption || "No caption"}
                      </button>
                      <p className="text-[12px] text-stone-500">
                        {row.type === "reel" ? "Reel" : "Post"}{row.source?.name ? `, ${row.source.name}` : ""}
                      </p>
                    </div>
                  </div>
                </td>
                <td>{authorLabel(row.author, row.authorId)}</td>
                <td>
                  <Status value={row.status} />
                  {row.suppressedForCommunity ? <p className="text-[12px] text-amber-800">Profile deleted</p> : null}
                </td>
                <td>{row.likeCount || 0}</td>
                <td>{row.commentCount || 0}</td>
                <td>{row.viewCount || 0}</td>
                <td>{row.openReports || 0}</td>
                <td>{list.salesUnavailable ? "—" : fmtInr(row.sales?.netRevenue)}</td>
                <td className="whitespace-nowrap text-stone-600">{fmtDate(row.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <PaginationBar
        page={url.page}
        totalPages={list.totalPages}
        total={list.total}
        shown={list.items.length}
        pageSize={PAGE_SIZE}
        noun="posts and reels"
        disabled={list.loading}
        onPage={url.setPage}
      />
    </div>
  );
}
