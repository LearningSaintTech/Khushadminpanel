import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  getAdminCommunityContent,
  getCommunityReport,
  listCommunityReports,
  resolveCommunityReport,
} from "./communityApi";
import { CheckField, Field } from "../../../../shared/ui/RecordForm";
import {
  ContentMedia,
  apiMessage,
  authorLabel,
  communityRowId,
  extractCommunityList,
  extractCommunityRecord,
  shortId,
} from "./communityShared";
import { btnOutline, btnPrimary, tableHeadClass } from "../../../../shared/ui/styles";
import { fieldClass, tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { formatDateTime as fmtDate } from "../../../../shared/lib/formatDate";
import { CursorBar, Facts, Person, RecordPage, RecordSection, Status } from "./communityUi";
import { ListBar, TableMessage } from "../../../../shared/ui/ListBar";
import { useCursor, useList, usePanelPath, usePeople, useRecord, useUrlFilters } from "./communityHooks";

const STATUSES = [
  { id: "all", label: "All statuses" },
  { id: "open", label: "Open" },
  { id: "dismissed", label: "Dismissed" },
  { id: "actioned", label: "Actioned" },
];
const TARGET_NAMES = { content: "Post or reel", project: "Project", comment: "Comment", user: "Person" };
const HIDE_QUESTIONS = {
  content: "Hide this post from the app?",
  project: "Hide this project from the app?",
  comment: "Delete this comment? This cannot be undone.",
};

const targetOf = (row) => String(row?.targetType || "").toLowerCase();

const fetchList = async (query) => {
  const res = await listCommunityReports(query);
  const data = res?.data ?? res ?? {};
  return {
    items: extractCommunityList(res, ["reports"]),
    nextCursor: data.nextCursor || null,
    hasMore: Boolean(data.hasMore),
  };
};
const fetchRecord = async (id) => {
  const report = extractCommunityRecord(await getCommunityReport(id));
  if (targetOf(report) !== "content" || !report.targetId) return report;
  try {
    return { ...report, content: extractCommunityRecord(await getAdminCommunityContent(report.targetId)) };
  } catch (err) {
    return { ...report, contentError: apiMessage(err) };
  }
};

function ReportRecord({ id, onClose, onChanged }) {
  const ap = usePanelPath();
  const { record, loading, error } = useRecord(id, fetchRecord);
  const [note, setNote] = useState("");
  const [notify, setNotify] = useState(true);
  const [acting, setActing] = useState(false);
  const target = targetOf(record);
  const people = usePeople([record?.reporterId, target === "user" ? record?.targetId : ""]);
  const isOpen = String(record?.status || "open").toLowerCase() === "open";

  const resolve = async (hide) => {
    if (!note.trim()) {
      toast.error("Write an admin note first");
      return;
    }
    if (!window.confirm(hide ? HIDE_QUESTIONS[target] || "Hide this from the app?" : "Dismiss this report? Nothing is hidden.")) return;
    setActing(true);
    try {
      await resolveCommunityReport(communityRowId(record), {
        status: hide ? "actioned" : "dismissed",
        adminNote: note.trim(),
        action: hide ? "hide_content" : "none",
        ...(hide && target === "content" ? { notify } : {}),
      });
      toast.success(!hide ? "Report dismissed" : target === "comment" ? "Comment deleted" : "Hidden from the app");
      onChanged();
      onClose();
    } catch (err) {
      toast.error(apiMessage(err));
    } finally {
      setActing(false);
    }
  };

  return (
    <RecordPage
      title="Report"
      detail={record?.reason ? record.reason[0].toUpperCase() + record.reason.slice(1) : undefined}
      loading={loading}
      error={error}
      busy={acting}
      onClose={onClose}
      actions={
        isOpen ? (
          <>
            <button type="button" className={btnOutline} disabled={acting} onClick={() => resolve(false)}>Dismiss report</button>
            {target !== "user" ? (
              <button type="button" className={btnPrimary} disabled={acting} onClick={() => resolve(true)}>
                {target === "comment" ? "Delete comment" : target === "project" ? "Hide project" : "Hide post"}
              </button>
            ) : null}
          </>
        ) : null
      }
    >
      {record ? (
        <>
          <RecordSection title="Report">
            <Facts
              items={[
                ["Reported by", <Person key="by" user={people[record.reporterId]} id={record.reporterId} to={ap(`community/users?id=${record.reporterId}`)} />],
                ["Phone", people[record.reporterId]?.phoneNumber ? `${people[record.reporterId].countryCode || ""} ${people[record.reporterId].phoneNumber}`.trim() : "—"],
                ["Status", <Status key="status" value={record.status} />],
                ["Reported on", fmtDate(record.createdAt)],
                ["What they wrote", record.details || "—", true],
              ]}
            />
          </RecordSection>
          <RecordSection title={`Reported ${(TARGET_NAMES[target] || "item").toLowerCase()}`}>
            {target === "user" ? (
              <>
                <Person user={people[record.targetId]} id={record.targetId} to={ap(`community/users?id=${record.targetId}`)} />
                <p className="text-stone-500">A report about a person can only be dismissed.</p>
              </>
            ) : target === "content" ? (
              record.content ? (
                <>
                  <Facts
                    items={[
                      ["Author", authorLabel(record.content.author, record.content.authorId)],
                      ["Type", record.content.type === "reel" ? "Reel" : "Post"],
                      ["Status", <Status key="status" value={record.content.status} />],
                      ["Full post", <Link key="open" className="text-brand-700 hover:underline" to={ap(`community/content?id=${record.targetId}`)}>Open</Link>],
                      ["Caption", record.content.caption || "No caption", true],
                    ]}
                  />
                  <div className="max-w-sm"><ContentMedia media={record.content.media} /></div>
                </>
              ) : <p className="text-stone-500">{record.contentError || "This post could not be loaded."}</p>
            ) : target === "project" ? (
              <Link className="font-medium text-brand-700 hover:underline" to={ap(`community/projects?id=${record.targetId}`)}>Open the project</Link>
            ) : (
              <p className="text-stone-500">Comment {shortId(record.targetId)}. Deleting it is permanent and closes its open reports.</p>
            )}
          </RecordSection>
          {isOpen ? (
            <RecordSection title="Decision">
              <Field label="Admin note" required hint="Why you are dismissing the report or hiding the item.">
                <textarea className={fieldClass} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
              {target === "content" ? (
                <CheckField checked={notify} onChange={setNotify}>Notify the author if the post is hidden</CheckField>
              ) : null}
            </RecordSection>
          ) : (
            <RecordSection title="Decision">
              <Facts
                items={[
                  ["Decided on", fmtDate(record.resolvedAt)],
                  ["Decided by", shortId(record.resolvedBy)],
                  ["Admin note", record.adminNote || "—", true],
                ]}
              />
            </RecordSection>
          )}
        </>
      ) : null}
    </RecordPage>
  );
}

export default function CommunityReports() {
  const url = useUrlFilters();
  const status = url.get("status") || "open";
  const filters = { limit: 20, ...(status !== "all" ? { status } : {}) };
  const pager = useCursor(filters);
  const list = useList(fetchList, { ...filters, ...(pager.cursor ? { cursor: pager.cursor } : {}) });
  const people = usePeople(list.items.flatMap((row) => [row.reporterId, targetOf(row) === "user" ? row.targetId : ""]));

  const id = url.get("id");
  if (id) return <ReportRecord key={id} id={id} onClose={url.close} onChanged={list.reload} />;

  return (
    <div className="text-stone-900">
      <ListBar
        title="Reports"
        onApply={url.apply}
        fields={[{ key: "status", label: "Status", type: "select", wide: true, none: "all", options: STATUSES, value: status }]}
      />
      <div className={tableScrollShell}>
        <table className="w-full min-w-[760px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Reason</th>
              <th className={thClass}>Reported item</th>
              <th className={thClass}>Reported by</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Date</th>
            </tr>
          </thead>
          <tbody>
            {list.loading || !list.items.length ? (
              <TableMessage columns={5} loading={list.loading}>{list.error || "No reports match these filters"}</TableMessage>
            ) : list.items.map((row) => {
              const rowId = communityRowId(row);
              return (
                <tr key={rowId} className="cursor-pointer border-b border-border/70" onClick={() => url.open(rowId)}>
                  <td>
                    <button type="button" className="block text-left font-medium text-stone-900 capitalize hover:underline">{row.reason || "—"}</button>
                    <p className="max-w-[20rem] truncate text-[12px] text-stone-500">{row.details || "No details"}</p>
                  </td>
                  <td>
                    <p>{TARGET_NAMES[targetOf(row)] || row.targetType || "—"}</p>
                    <p className="text-[12px] text-stone-500">
                      {targetOf(row) === "user" && people[row.targetId] ? authorLabel(people[row.targetId], row.targetId) : shortId(row.targetId)}
                    </p>
                  </td>
                  <td><Person user={people[row.reporterId]} id={row.reporterId} /></td>
                  <td><Status value={row.status} /></td>
                  <td className="whitespace-nowrap text-stone-600">{fmtDate(row.createdAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <CursorBar pager={pager} list={list} noun="reports" />
    </div>
  );
}
