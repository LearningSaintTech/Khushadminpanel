import { useCallback, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ApproveReadyModal } from "./ApproveReadyModal";
import { approveWalletChange, getWalletChanges, rejectWalletChange } from "./walletApi";
import { useModuleAccess } from "../../../../shared/context/ModuleAccessContext";
import { ListActions } from "../../../../shared/ui/ListActions";
import { ListWithPanel, RecordPanel } from "../../../../shared/ui/RecordPanel";
import { rowPanelProps } from "../../../../shared/ui/rowPanel";
import { btnOutline, btnPrimary, tableHeadClass } from "../../../../shared/ui/styles";
import { thClass, tableScrollShell } from "../../../../shared/lib/classNames";
import { inputClass } from "./walletShared";
import { CHANGE_STATUSES, fmtInr, fmtNumber, fmtWhen } from "./walletLabels";
import { usePagedList } from "./usePagedList";
import { Change, ListFoot, RefreshButton, TableMessage } from "./walletUi";

const TONES = {
  REQUESTED: "bg-warning-bg text-warning",
  COMPLETED: "bg-success-bg text-success",
  REJECTED: "bg-danger-bg text-danger",
};
const amountOf = (row) => (row.walletType === "cash" ? fmtInr(row.amount) : `${fmtNumber(row.amount)} pts`);

/** Why this person cannot approve the request; empty when they can. The server says if they may approve their own. */
const blocked = (row, limit) =>
  row.mine && row.selfBlock !== "" ? row.selfBlock || "You asked for this, so someone else must approve it." : row.aboveLimit ? (limit ? `Above your ${fmtInr(limit)} limit.` : "Your role cannot approve this.") : "";

/** Wallet changes staff asked for. A second person approves each one before the balance moves. */
export default function WalletChanges() {
  const { canMutate } = useModuleAccess();
  const mayAct = canMutate(["admin-wallet"]);
  const [params] = useSearchParams();
  const [status, setStatus] = useState(params.get("status") ?? "");
  const [openId, setOpenId] = useState(params.get("id"));
  const [busy, setBusy] = useState("");
  const [bulk, setBulk] = useState(false);
  const [approvalLimit, setApprovalLimit] = useState(null);

  const fetchPage = useCallback(async (page, limit) => {
    const res = await getWalletChanges(page, limit, { status });
    setApprovalLimit(res?.data?.approvalLimit ?? null);
    return res;
  }, [status]);
  const { list, loading, error, load, limit, setLimit } = usePagedList(fetchPage);

  const act = async (row, work, done) => {
    setBusy(row._id);
    try {
      await work();
      toast.success(done);
    } catch (err) {
      toast.error(err?.message || "That did not work. Try again.", { duration: 7000 });
    } finally {
      setBusy("");
      load(list.page);
    }
  };
  const approve = (row) => {
    const sentence = `${row.action === "credit" ? "Add" : "Take"} ${amountOf(row)} ${row.action === "credit" ? "to" : "from"} ${row.userName || "this customer"}'s ${row.walletType === "cash" ? "wallet" : "points"}?`;
    if (window.confirm(sentence)) act(row, () => approveWalletChange(row._id), "Approved. The balance has changed.");
  };
  const reject = (row) => {
    const reason = window.prompt("Why is this rejected? (optional)");
    if (reason !== null) act(row, () => rejectWalletChange(row._id, reason), "Rejected. The balance stays as it is.");
  };

  const open = list.items.find((row) => row._id === openId);
  const waiting = open?.status === "REQUESTED";
  const why = open && waiting ? blocked(open, approvalLimit) : "";
  const panel = open ? (
    <RecordPanel
      title={`${open.action === "credit" ? "Add" : "Take"} ${amountOf(open)}`}
      subtitle={open.userName || open.userPhone}
      onClose={() => setOpenId(null)}
      footer={waiting && mayAct ? (
        <>
          <button type="button" className={btnPrimary} disabled={Boolean(busy || why)} title={why} onClick={() => approve(open)}>{busy === open._id ? "Working…" : "Approve"}</button>
          <button type="button" className={btnOutline} disabled={Boolean(busy)} onClick={() => reject(open)}>Reject</button>
        </>
      ) : null}
      sections={[
        { title: "Change", rows: [
          ["Status", CHANGE_STATUSES[open.status]],
          ["Wallet", open.walletType === "cash" ? "Cash wallet" : "Points"],
          ["Worth", open.walletType === "reward" ? fmtInr(open.valueInr) : ""],
          ["Balance", open.balanceAfter == null ? "" : `${fmtNumber(open.balanceBefore)} → ${fmtNumber(open.balanceAfter)}`],
          ["Phone", open.userPhone],
        ] },
        { title: "Reason", text: open.reason },
        { title: "Why it was rejected", text: open.rejectReason },
        { title: "People", rows: [
          ["Asked by", open.requestedByName || open.requestedByRole],
          ["Asked", fmtWhen(open.createdAt)],
          [open.status === "REJECTED" ? "Rejected by" : "Approved by", open.decidedAt ? `${open.decidedByName || open.decidedByRole}${open.selfApproved ? " (own request)" : ""}` : ""],
          ["Decided", open.decidedAt ? fmtWhen(open.decidedAt) : ""],
        ] },
        { title: "Approval", text: why },
      ]}
    />
  ) : null;

  return (
    <div className="text-stone-900">
      <div className="list-bar flex flex-wrap items-center gap-2">
        <h1 className="shrink-0">Balance changes</h1>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass} aria-label="Status">
          <option value="">All requests</option>
          {Object.entries(CHANGE_STATUSES).filter(([key]) => key !== "PROCESSING").map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <ListActions>
          <RefreshButton onClick={() => load(list.page)} loading={loading} />
          {mayAct ? <button type="button" className={btnPrimary} onClick={() => setBulk(true)}>Approve all ready</button> : null}
        </ListActions>
      </div>
      <ListWithPanel panel={panel}>
        <div className={tableScrollShell}>
          <table className="w-full min-w-[760px] text-left text-[12px]">
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Asked</th>
                <th className={thClass}>Customer</th>
                <th className={thClass}>Wallet</th>
                <th className={`${thClass} text-right`}>Change</th>
                <th className={thClass}>Reason</th>
                <th className={thClass}>Asked by</th>
                <th className={thClass}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {loading || error || !list.items.length ? (
                <TableMessage colSpan={7} loading={loading} error={error} empty={status === "REQUESTED" ? "Nothing is waiting for approval." : "No balance changes yet. Ask for one from a customer's wallet."} />
              ) : list.items.map((row) => (
                <tr key={row._id} {...rowPanelProps({ open: openId === row._id, onToggle: () => setOpenId((id) => (id === row._id ? null : row._id)), label: `Open the change for ${row.userName || "customer"}` })}>
                  <td className="whitespace-nowrap text-stone-600">{fmtWhen(row.createdAt)}</td>
                  <td><span className="block font-medium text-stone-900">{row.userName || "—"}</span><span className="text-stone-500">{row.userPhone}</span></td>
                  <td className="text-stone-600">{row.walletType === "cash" ? "Cash" : "Points"}</td>
                  <td className="text-right"><Change isIn={row.action === "credit"} text={amountOf(row)} /></td>
                  <td className="max-w-[240px]"><span className="line-clamp-2 text-stone-700">{row.reason}</span></td>
                  <td className="text-stone-600">{row.mine ? "You" : row.requestedByName || row.requestedByRole}</td>
                  <td><span className={`inline-flex rounded-full px-2 py-0.5 text-[12px] font-semibold whitespace-nowrap ${TONES[row.status] || "bg-canvas-muted text-stone-600"}`}>{CHANGE_STATUSES[row.status] || row.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ListWithPanel>
      <ListFoot list={list} limit={limit} onLimit={setLimit} onPage={load} loading={loading} noun="requests" />
      {bulk ? <ApproveReadyModal onClose={() => setBulk(false)} onDone={() => load(list.page)} /> : null}
    </div>
  );
}
