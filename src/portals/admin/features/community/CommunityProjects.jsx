import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Check } from "lucide-react";
import {
  approveCommunityProject,
  getCommunityProject,
  listCommunityProjectCategories,
  listCommunityProjects,
  rejectCommunityProject,
} from "./communityApi";
import { Field } from "../../../../shared/ui/RecordForm";
import { apiMessage, communityRowId, extractCommunityList, extractCommunityRecord } from "./communityShared";
import { btnOutline, btnPrimary, tableHeadClass } from "../../../../shared/ui/styles";
import { fieldClass, tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { formatDateTime as fmtDate } from "../../../../shared/lib/formatDate";
import { CursorBar, Facts, Person, RecordPage, RecordSection, Status } from "./communityUi";
import { ListBar, TableMessage } from "../../../../shared/ui/ListBar";
import { useCursor, useList, usePanelPath, usePeople, useRecord, useUrlFilters } from "./communityHooks";

const STATUSES = [
  { id: "all", label: "All statuses" },
  { id: "pending", label: "Waiting for approval" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
];

const projectTitle = (row) => row?.title || row?.name || "Untitled project";
const projectStatus = (row) => String(row?.status || "pending").toLowerCase();
const imageUrl = (image) => (typeof image === "string" ? image : image?.url || "");
const projectCover = (row) => imageUrl(row?.cover) || imageUrl((row?.images || [])[0]);
const projectCategories = (row) => (row?.categories || []).map((c) => (typeof c === "string" ? c : c?.name)).filter(Boolean);

const fetchList = async (query) => {
  const res = await listCommunityProjects(query);
  const data = res?.data ?? res ?? {};
  return { items: extractCommunityList(res), nextCursor: data.nextCursor || null, hasMore: Boolean(data.hasMore) };
};
const fetchRecord = async (id) => extractCommunityRecord(await getCommunityProject(id));

async function approve(id, title) {
  if (!window.confirm(`Approve "${title}"? It will show in the app.`)) return false;
  try {
    await approveCommunityProject(id);
    toast.success("Project approved");
    return true;
  } catch (err) {
    toast.error(apiMessage(err));
    return false;
  }
}

function ProjectRecord({ id, onClose, onChanged }) {
  const ap = usePanelPath();
  const { record, loading, error } = useRecord(id, fetchRecord);
  const people = usePeople([record?.authorId]);
  const [reason, setReason] = useState("");
  const [acting, setActing] = useState(false);
  const pending = projectStatus(record) === "pending";
  const images = [imageUrl(record?.cover), ...(record?.images || []).map(imageUrl)].filter(Boolean);

  const finish = async (action) => {
    setActing(true);
    const done = await action();
    setActing(false);
    if (!done) return;
    onChanged();
    onClose();
  };
  const reject = async () => {
    if (!reason.trim()) {
      toast.error("Write a reason first");
      return false;
    }
    try {
      await rejectCommunityProject(id, reason.trim());
      toast.success("Project rejected");
      return true;
    } catch (err) {
      toast.error(apiMessage(err));
      return false;
    }
  };

  return (
    <RecordPage
      title="Project"
      detail={record ? projectTitle(record) : undefined}
      loading={loading}
      error={error}
      busy={acting}
      onClose={onClose}
      actions={
        pending ? (
          <>
            <button type="button" className={`${btnOutline} text-danger`} disabled={acting} onClick={() => finish(reject)}>Reject</button>
            <button type="button" className={btnPrimary} disabled={acting} onClick={() => finish(() => approve(id, projectTitle(record)))}>Approve</button>
          </>
        ) : null
      }
    >
      {record ? (
        <>
          <RecordSection title="Details">
            <Facts
              items={[
                ["Creator", <Person key="by" user={people[record.authorId]} id={record.authorId} to={ap(`community/users?id=${record.authorId}`)} />],
                ["Status", <Status key="status" value={projectStatus(record)} />],
                ["Submitted", fmtDate(record.submittedAt || record.createdAt)],
                ["Last changed", fmtDate(record.updatedAt)],
                ["Categories", projectCategories(record).join(", ") || "—"],
                ["Tools", (record.tools || []).join(", ") || "—"],
                ["Description", record.description || "—", true],
                record.rejectionReason ? ["Why it was rejected", record.rejectionReason, true] : null,
              ]}
            />
          </RecordSection>
          <RecordSection title="Pictures">
            {images.length ? (
              <div className="flex flex-wrap gap-2">
                {images.map((url, i) => (
                  <a key={`${url}-${i}`} href={url} target="_blank" rel="noreferrer">
                    <img src={url} alt={i ? `Picture ${i + 1}` : "Cover"} className="h-32 w-32 rounded-md object-cover" />
                  </a>
                ))}
              </div>
            ) : <p className="text-stone-500">None</p>}
          </RecordSection>
          {pending ? (
            <RecordSection title="Rejecting it?" hint="The creator sees this reason. Not needed to approve.">
              <Field label="Reason" hint={`${reason.length}/500`}>
                <textarea className={fieldClass} rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
              </Field>
            </RecordSection>
          ) : null}
        </>
      ) : null}
    </RecordPage>
  );
}

export default function CommunityProjects() {
  const url = useUrlFilters();
  const [categories, setCategories] = useState([]);
  const status = url.get("status") || "pending";
  const category = url.get("category");
  const filters = { status, category: category || "all", limit: 20 };
  const pager = useCursor(filters);
  const list = useList(fetchList, { ...filters, ...(pager.cursor ? { cursor: pager.cursor } : {}) });
  const people = usePeople(list.items.map((row) => row.authorId));

  useEffect(() => {
    listCommunityProjectCategories({ limit: 50 })
      .then((res) => setCategories(extractCommunityList(res, ["projectCategories"])))
      .catch(() => setCategories([]));
  }, []);

  const id = url.get("id");
  if (id) return <ProjectRecord key={id} id={id} onClose={url.close} onChanged={list.reload} />;

  return (
    <div className="text-stone-900">
      <ListBar
        title="Projects"
        onApply={url.apply}
        fields={[
          { key: "status", label: "Status", type: "select", none: "all", options: STATUSES, value: status },
          {
            key: "category",
            label: "Category",
            type: "select",
            value: category,
            options: [{ id: "", label: "All categories" }, ...categories.map((c) => ({ id: c.name, label: c.name }))],
          },
        ]}
      />
      <div className={tableScrollShell}>
        <table className="w-full min-w-[760px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Project</th>
              <th className={thClass}>Creator</th>
              <th className={thClass}>Category</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Submitted</th>
              <th className={thClass}><span className="sr-only">Approve</span></th>
            </tr>
          </thead>
          <tbody>
            {list.loading || !list.items.length ? (
              <TableMessage columns={6} loading={list.loading}>{list.error || "No projects match these filters"}</TableMessage>
            ) : list.items.map((row) => {
              const rowId = communityRowId(row);
              const cover = projectCover(row);
              return (
                <tr key={rowId} className="cursor-pointer border-b border-border/70" onClick={() => url.open(rowId)}>
                  <td>
                    <div className="flex items-center gap-2">
                      {cover ? <img src={cover} alt="" className="h-9 w-9 shrink-0 rounded-md object-cover" /> : <div className="h-9 w-9 shrink-0 rounded-md bg-canvas-muted" />}
                      <button type="button" className="text-left font-medium text-stone-900 hover:underline">{projectTitle(row)}</button>
                    </div>
                  </td>
                  <td><Person user={people[row.authorId]} id={row.authorId} /></td>
                  <td>{projectCategories(row).join(", ") || "—"}</td>
                  <td><Status value={projectStatus(row)} /></td>
                  <td className="whitespace-nowrap text-stone-600">{fmtDate(row.submittedAt || row.createdAt)}</td>
                  <td className="text-right">
                    {projectStatus(row) === "pending" ? (
                      <button
                        type="button"
                        className={btnOutline}
                        onClick={async (event) => {
                          event.stopPropagation();
                          if (await approve(rowId, projectTitle(row))) list.reload();
                        }}
                      >
                        <Check size={13} aria-hidden /> Approve
                      </button>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <CursorBar pager={pager} list={list} noun="projects" />
    </div>
  );
}
