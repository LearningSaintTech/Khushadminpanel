import { useState } from "react";
import toast from "react-hot-toast";
import { Check, ExternalLink, KeyRound } from "lucide-react";
import {
  getCommunityDesigner,
  grantCommunityDesignerPanelAccess,
  listCommunityDesigners,
  rejectCommunityDesigner,
  verifyCommunityDesigner,
} from "./communityDesignersApi";
import { PaginationBar } from "../notifications/notificationsShared";
import { Field } from "../../../../shared/ui/RecordForm";
import { apiMessage, communityRowId, extractCommunityList, extractCommunityRecord } from "./communityShared";
import { btnOutline, btnPrimary, tableHeadClass } from "../../../../shared/ui/styles";
import { fieldClass, tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { formatDateTime as fmtDate } from "../../../../shared/lib/formatDate";
import { Facts, RecordPage, RecordSection, Status } from "./communityUi";
import { ListBar, TableMessage } from "../../../../shared/ui/ListBar";
import { useList, useRecord, useUrlFilters } from "./communityHooks";

const PAGE_SIZE = 20;
const STATUSES = [
  { id: "", label: "All statuses" },
  { id: "pending", label: "Waiting for review" },
  { id: "verified", label: "Verified" },
  { id: "rejected", label: "Rejected" },
];

const fetchList = async (query) => {
  const res = await listCommunityDesigners(query);
  const items = extractCommunityList(res, ["designers", "users", "applications"]);
  const data = res?.data ?? res ?? {};
  const pages = data.pagination || {};
  return { items, total: pages.total ?? data.total ?? items.length, totalPages: pages.pages || pages.totalPages || 1 };
};
const fetchRecord = async (id) => extractCommunityRecord(await getCommunityDesigner(id));

const hasPanelAccess = (row) =>
  Boolean(row?.hasDesignerPanelAccess ?? row?.designerPanelAccess ?? row?.hasPanelAccess ?? row?.panelAccessGranted);

/** Asks, runs the action and says what happened. Resolves to true when it was done. */
async function act(question, action, done) {
  if (question && !window.confirm(question)) return false;
  try {
    await action();
    toast.success(done);
    return true;
  } catch (err) {
    toast.error(apiMessage(err));
    return false;
  }
}
const verify = (row) =>
  act(
    `Verify ${row.name || "this designer"}? They get the community designer badge, not a login to the Designers panel.`,
    () => verifyCommunityDesigner(communityRowId(row)),
    "Designer verified",
  );
const grantAccess = (row) =>
  act(
    `Give ${row.name || "this designer"} access to the Designers panel? Their account, inventory and earnings stay linked.`,
    () => grantCommunityDesignerPanelAccess(communityRowId(row)),
    "Panel access given",
  );

function Avatar({ src }) {
  return src ? (
    <img src={src} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
  ) : (
    <div className="h-9 w-9 shrink-0 rounded-full bg-canvas-muted" />
  );
}

function DesignerRecord({ id, onClose, onChanged }) {
  const { record, loading, error, reload } = useRecord(id, fetchRecord);
  const [reason, setReason] = useState("");
  const [acting, setActing] = useState(false);
  const status = record?.designerVerificationStatus;
  const skills = record?.designerSkills || [];
  const links = (record?.designerSocialLinks || []).filter((l) => l?.url && l.enabled !== false);
  const experience = record?.designerWorkExperience || [];
  const education = record?.designerEducation || [];

  const run = async (action) => {
    setActing(true);
    if (await action()) {
      setReason("");
      await reload();
      onChanged();
    }
    setActing(false);
  };
  const reject = () => {
    if (!reason.trim()) {
      toast.error("Write a reason first");
      return false;
    }
    return act("", () => rejectCommunityDesigner(id, reason.trim()), "Designer rejected");
  };

  return (
    <RecordPage
      title="Designer"
      detail={record?.name}
      loading={loading}
      error={error}
      busy={acting}
      onClose={onClose}
      actions={
        status === "pending" ? (
          <>
            <button type="button" className={`${btnOutline} text-danger`} disabled={acting} onClick={() => run(reject)}>Reject</button>
            <button type="button" className={btnPrimary} disabled={acting} onClick={() => run(() => verify(record))}>Verify</button>
          </>
        ) : status === "verified" && !hasPanelAccess(record) ? (
          <button type="button" className={btnPrimary} disabled={acting} onClick={() => run(() => grantAccess(record))}>Give panel access</button>
        ) : null
      }
    >
      {record ? (
        <>
          <RecordSection title="Profile">
            {record.designerCoverImage || record.profileImage ? (
              <div className="flex gap-2">
                {record.profileImage ? <img src={record.profileImage} alt="Profile" className="h-28 w-28 rounded-md object-cover" /> : null}
                {record.designerCoverImage ? <img src={record.designerCoverImage} alt="Cover" className="h-28 w-full max-w-sm min-w-0 rounded-md object-cover" /> : null}
              </div>
            ) : null}
            <Facts
              items={[
                ["Username", record.username ? `@${record.username}` : "—"],
                ["Status", <Status key="status" value={status} />],
                hasPanelAccess(record) ? ["Designers panel", "Has access"] : null,
                ["Also a creator", record.isCreator ? "Yes" : "No"],
                ["Phone", record.phoneNumber || "—"],
                ["Location", record.designerLocation || "—"],
                ["Submitted", fmtDate(record.designerSubmittedAt)],
                record.designerRejectedAt
                  ? ["Rejected on", fmtDate(record.designerRejectedAt)]
                  : ["Verified on", fmtDate(record.designerVerifiedAt)],
                ["Sign-up step", record.designerOnboardingStep || "—"],
                record.designerTagline ? ["Tagline", record.designerTagline, true] : null,
                record.designerBio ? ["About", record.designerBio, true] : null,
                record.designerRejectionReason ? ["Why they were rejected", record.designerRejectionReason, true] : null,
              ]}
            />
          </RecordSection>
          {skills.length ? (
            <RecordSection title="Skills">
              <p>{skills.map((s) => `${s.name}${s.proficiency != null ? ` (${s.proficiency}%)` : ""}`).join(", ")}</p>
            </RecordSection>
          ) : null}
          {links.length ? (
            <RecordSection title="Links">
              <ul className="space-y-1.5">
                {links.map((l, i) => (
                  <li key={`${l.url}-${i}`}>
                    <a
                      href={/^https?:\/\//i.test(l.url) ? l.url : `https://${l.url}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-brand-700 hover:underline"
                    >
                      {l.label || l.platform || l.url} <ExternalLink size={12} aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            </RecordSection>
          ) : null}
          {experience.length ? (
            <RecordSection title="Experience">
              <ul className="space-y-1.5">
                {experience.map((e, i) => (
                  <li key={i}>
                    <span className="font-medium">{e.title || "Role"}</span>{e.company ? ` at ${e.company}` : ""}
                    <span className="block text-[12px] text-stone-500">{e.startDate || "?"} to {e.isPresent ? "now" : e.endDate || "?"}</span>
                  </li>
                ))}
              </ul>
            </RecordSection>
          ) : null}
          {education.length ? (
            <RecordSection title="Education">
              <ul className="space-y-1.5">
                {education.map((e, i) => (
                  <li key={i}>
                    <span className="font-medium">{e.degree || e.fieldOfStudy || "Education"}</span>{e.institution ? `, ${e.institution}` : ""}
                  </li>
                ))}
              </ul>
            </RecordSection>
          ) : null}
          {status === "pending" ? (
            <RecordSection title="Rejecting them?" hint="Not needed to verify.">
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

export default function CommunityDesigners() {
  const url = useUrlFilters();
  const query = { page: url.page, limit: PAGE_SIZE };
  if (url.get("status")) query.status = url.get("status");
  if (url.get("q")) query.search = url.get("q");
  const list = useList(fetchList, query);

  const id = url.get("id");
  if (id) return <DesignerRecord key={id} id={id} onClose={url.close} onChanged={list.reload} />;

  const rowAction = (row) => {
    if (row.designerVerificationStatus === "pending") return { label: "Verify", icon: Check, run: verify };
    if (row.designerVerificationStatus === "verified" && !hasPanelAccess(row)) {
      return { label: "Give panel access", icon: KeyRound, run: grantAccess };
    }
    return null;
  };

  return (
    <div className="text-stone-900">
      <ListBar
        title="Designers"
        search={{
          value: url.get("q"),
          placeholder: "Name, username or phone",
          onSearch: (q) => (q === url.get("q") ? list.reload() : url.apply({ q })),
        }}
        onApply={url.apply}
        fields={[{ key: "status", label: "Status", type: "select", wide: true, options: STATUSES, value: url.get("status") }]}
      />
      <div className={tableScrollShell}>
        <table className="w-full min-w-[820px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Designer</th>
              <th className={thClass}>Phone</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Location</th>
              <th className={thClass}>Submitted</th>
              <th className={thClass}><span className="sr-only">Next step</span></th>
            </tr>
          </thead>
          <tbody>
            {list.loading || !list.items.length ? (
              <TableMessage columns={6} loading={list.loading}>{list.error || "No designers match these filters"}</TableMessage>
            ) : list.items.map((row) => {
              const rowId = communityRowId(row);
              const action = rowAction(row);
              return (
                <tr key={rowId} className="cursor-pointer border-b border-border/70" onClick={() => url.open(rowId)}>
                  <td>
                    <div className="flex items-center gap-2">
                      <Avatar src={row.profileImage} />
                      <div className="min-w-0">
                        <button type="button" className="block text-left font-medium text-stone-900 hover:underline">{row.name || "No name"}</button>
                        <p className="text-[12px] text-stone-500">
                          {row.username ? `@${row.username}` : "No username"}{row.isActive === false ? ", inactive" : ""}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td>{row.phoneNumber || "—"}</td>
                  <td><Status value={row.designerVerificationStatus} /></td>
                  <td>{row.designerLocation || "—"}</td>
                  <td className="whitespace-nowrap text-stone-600">{fmtDate(row.designerSubmittedAt || row.updatedAt)}</td>
                  <td className="text-right">
                    {action ? (
                      <button
                        type="button"
                        className={btnOutline}
                        onClick={async (event) => {
                          event.stopPropagation();
                          if (await action.run(row)) list.reload();
                        }}
                      >
                        <action.icon size={13} aria-hidden /> {action.label}
                      </button>
                    ) : null}
                  </td>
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
        noun="designers"
        disabled={list.loading}
        onPage={url.setPage}
      />
    </div>
  );
}
