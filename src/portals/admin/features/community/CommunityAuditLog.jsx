import { Link } from "react-router-dom";
import { listCommunityModerationLogs } from "./communityApi";
import { PaginationBar } from "../notifications/notificationsShared";
import { communityPageMeta, shortId } from "./communityShared";
import { formatDateTime as fmtDate } from "../../../../shared/lib/formatDate";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { ListBar, TableMessage } from "../../../../shared/ui/ListBar";
import { useList, usePanelPath, useUrlFilters } from "./communityHooks";

const PAGE_SIZE = 30;
const ACTIONS = [
  { id: "", label: "All actions" },
  { id: "content.remove", label: "Post removed" },
  { id: "content.restore", label: "Post restored" },
  { id: "comment.delete", label: "Comment deleted" },
  { id: "source.create", label: "Source created" },
  { id: "source.update", label: "Source changed" },
  { id: "source.disable", label: "Source hidden" },
];
const TARGETS = [
  { id: "", label: "Everything" },
  { id: "content", label: "Post or reel" },
  { id: "comment", label: "Comment" },
  { id: "user", label: "User" },
  { id: "source", label: "Source" },
];
const labelOf = (options, id) => options.find((o) => o.id === id)?.label || id || "—";

const fetchList = async (query) => communityPageMeta(await listCommunityModerationLogs(query));

export default function CommunityAuditLog() {
  const ap = usePanelPath();
  const url = useUrlFilters();
  const query = { page: url.page, limit: PAGE_SIZE };
  ["action", "targetType", "from", "to"].forEach((key) => {
    if (url.get(key)) query[key] = url.get(key);
  });
  const list = useList(fetchList, query);

  const targetLink = (row) => {
    if (row.targetType === "content" && row.targetId) return ap(`community/content?id=${row.targetId}`);
    if (row.targetType === "user" && row.targetId) return ap(`community/users?id=${row.targetId}`);
    if (row.targetAuthorId) return ap(`community/users?id=${row.targetAuthorId}`);
    return "";
  };

  return (
    <div className="text-stone-900">
      <ListBar
        title="Audit log"
        onApply={url.apply}
        fields={[
          { key: "action", label: "Action", type: "select", options: ACTIONS, value: url.get("action") },
          { key: "targetType", label: "Done to", type: "select", options: TARGETS, value: url.get("targetType") },
          { key: "from", label: "From", type: "date", value: url.get("from") },
          { key: "to", label: "To", type: "date", value: url.get("to") },
        ]}
      />
      <div className={tableScrollShell}>
        <table className="w-full min-w-[720px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Date</th>
              <th className={thClass}>Action</th>
              <th className={thClass}>Done to</th>
              <th className={thClass}>Reason</th>
              <th className={thClass}>Done by</th>
            </tr>
          </thead>
          <tbody>
            {list.loading || !list.items.length ? (
              <TableMessage columns={5} loading={list.loading}>{list.error || "Nothing matches these filters"}</TableMessage>
            ) : list.items.map((row) => {
              const href = targetLink(row);
              return (
                <tr key={row.id || row._id} className="border-b border-border/70">
                  <td className="whitespace-nowrap text-stone-600">{fmtDate(row.createdAt)}</td>
                  <td className="font-medium text-stone-900">{labelOf(ACTIONS, row.action)}</td>
                  <td>
                    {labelOf(TARGETS, row.targetType)}{" "}
                    {href ? <Link className="text-brand-700 hover:underline" to={href}>{shortId(row.targetId)}</Link> : <span className="text-stone-500">{shortId(row.targetId)}</span>}
                  </td>
                  <td className="max-w-[24rem] text-stone-600">{row.reason || "—"}</td>
                  <td className="text-stone-600">{shortId(row.adminId)}{row.adminRole ? `, ${row.adminRole}` : ""}</td>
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
        noun="entries"
        disabled={list.loading}
        onPage={url.setPage}
      />
    </div>
  );
}
