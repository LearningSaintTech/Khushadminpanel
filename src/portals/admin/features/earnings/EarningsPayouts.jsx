import { useState } from "react";
import toast from "react-hot-toast";
import { getEarningsPayouts, payEarningsPayout, rejectEarningsPayout } from "./earningsApi";
import { PaginationBar } from "../notifications/notificationsShared";
import { Facts, Person, RecordPage, RecordSection, Status } from "../community/communityUi";
import { ListBar, TableMessage } from "../../../../shared/ui/ListBar";
import { useList, usePanelPath, usePeople, useUrlFilters } from "../community/communityHooks";
import { Field } from "../../../../shared/ui/RecordForm";
import { PAYOUT_LABELS, earningsPage } from "./earningsShared";
import { apiMessage, communityRowId, fmtInr } from "../community/communityShared";
import { btnOutline, btnPrimary, tableHeadClass } from "../../../../shared/ui/styles";
import { fieldClass, tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { formatDateTime as fmtDate } from "../../../../shared/lib/formatDate";

const PAGE_SIZE = 20;
const STATUSES = [{ id: "all", label: "All statuses" }, ...Object.entries(PAYOUT_LABELS).map(([id, label]) => ({ id, label }))];

const fetchList = async (query) => earningsPage(await getEarningsPayouts(query));
const isOpen = (row) => ["requested", "processing", "pending"].includes(String(row?.status || "").toLowerCase());
const methodOf = (row) => row.methodSnapshot || row.method || row.payoutMethod || {};

function methodText(row) {
  const method = methodOf(row);
  if (method.type === "upi") return `UPI, ${method.upiId || "no ID"}`;
  if (method.type === "bank") return `${method.bankName || "Bank"}, ${method.accountNumber || "no account number"}`;
  return "—";
}

function PayoutRecord({ row, user, onClose, onChanged }) {
  const ap = usePanelPath();
  const [notes, setNotes] = useState("");
  const [acting, setActing] = useState(false);
  const method = methodOf(row);
  const open = isOpen(row);

  const finish = async (pay) => {
    const amount = fmtInr(row.amount);
    const question = pay
      ? `Mark ${amount} as paid? Only do this after the money has been sent. It cannot be undone here.`
      : `Reject this payout? ${amount} goes back to their earnings balance.`;
    if (!window.confirm(question)) return;
    setActing(true);
    try {
      await (pay ? payEarningsPayout : rejectEarningsPayout)(communityRowId(row), notes.trim() ? { notes: notes.trim() } : {});
      toast.success(pay ? "Payout marked paid" : "Payout rejected, balance restored");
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
      title="Payout"
      detail={fmtInr(row.amount)}
      busy={acting}
      onClose={onClose}
      actions={
        open ? (
          <>
            <button type="button" className={`${btnOutline} text-danger`} disabled={acting} onClick={() => finish(false)}>Reject</button>
            <button type="button" className={btnPrimary} disabled={acting} onClick={() => finish(true)}>Mark paid</button>
          </>
        ) : null
      }
    >
      <RecordSection title="Request">
        <Facts
          items={[
            ["Requested by", <Person key="by" user={user} id={row.userId} to={ap(`community/users?id=${row.userId}`)} />],
            ["Amount", fmtInr(row.amount)],
            ["Status", <Status key="status" value={row.status} label={PAYOUT_LABELS[row.status]} />],
            ["Requested on", fmtDate(row.createdAt)],
            row.processedAt ? ["Finished on", fmtDate(row.processedAt)] : null,
            row.adminNotes ? ["Admin note", row.adminNotes, true] : null,
          ]}
        />
      </RecordSection>
      <RecordSection title="Where to send it">
        <Facts
          items={
            method.type === "upi"
              ? [["Method", "UPI"], ["UPI ID", method.upiId || "—"], ["Label", method.label || "—"], ["Verified", method.isVerified ? "Yes" : "No"]]
              : method.type === "bank"
                ? [
                    ["Bank", method.bankName || "—"],
                    ["Account holder", method.accountHolderName || "—"],
                    ["Account number", method.accountNumber || "—"],
                    ["IFSC", method.ifsc || "—"],
                    ["Verified", method.isVerified ? "Yes" : "No"],
                  ]
                : [["Method", "—"]]
          }
        />
      </RecordSection>
      {open ? (
        <RecordSection title="Note">
          <Field label="Note (optional)" hint="The bank or UPI reference, or why it is rejected.">
            <textarea className={fieldClass} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </RecordSection>
      ) : null}
    </RecordPage>
  );
}

const EarningsPayouts = () => {
  const url = useUrlFilters();
  const status = url.get("status") || "requested";
  const query = { page: url.page, limit: PAGE_SIZE };
  if (status !== "all") query.status = status;
  if (url.get("userId")) query.userId = url.get("userId");
  const list = useList(fetchList, query);
  const people = usePeople(list.items.map((row) => row.userId));

  const id = url.get("id");
  const openRow = id ? list.items.find((row) => communityRowId(row) === id) : null;
  if (openRow) return <PayoutRecord key={id} row={openRow} user={people[openRow.userId]} onClose={url.close} onChanged={list.reload} />;

  return (
    <div className="text-stone-900">
      <ListBar
        title="Payouts"
        onApply={url.apply}
        fields={[
          { key: "status", label: "Status", type: "select", wide: true, none: "all", options: STATUSES, value: status },
          { key: "userId", label: "User ID", type: "text", wide: true, value: url.get("userId") },
        ]}
      />
      <div className={tableScrollShell}>
        <table className="w-full min-w-[760px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Requested by</th>
              <th className={thClass}>Amount</th>
              <th className={thClass}>Send to</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Requested on</th>
              <th className={thClass}><span className="sr-only">Open</span></th>
            </tr>
          </thead>
          <tbody>
            {list.loading || !list.items.length ? (
              <TableMessage columns={6} loading={list.loading}>{list.error || "No payouts match these filters"}</TableMessage>
            ) : list.items.map((row) => (
              <tr key={communityRowId(row)} className="cursor-pointer border-b border-border/70" onClick={() => url.open(communityRowId(row))}>
                <td><Person user={people[row.userId]} id={row.userId} /></td>
                <td className="font-semibold text-stone-900">{fmtInr(row.amount)}</td>
                <td>{methodText(row)}</td>
                <td><Status value={row.status} label={PAYOUT_LABELS[row.status]} /></td>
                <td className="whitespace-nowrap text-stone-600">{fmtDate(row.createdAt)}</td>
                <td className="text-right">
                  <button type="button" className={btnOutline}>{isOpen(row) ? "Pay or reject" : "View"}</button>
                </td>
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
        noun="payouts"
        disabled={list.loading}
        onPage={url.setPage}
      />
    </div>
  );
};

export default EarningsPayouts;
