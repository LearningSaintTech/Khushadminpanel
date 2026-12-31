import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Banknote, Check, RefreshCw, RotateCw } from "lucide-react";
import {
  listRefundRequests,
  processRefundRequest,
  approveRefundRequest,
  markRefundManualComplete,
} from "../api/refundApi.js";
import { useModuleAccess } from "../../../../../shared/context/ModuleAccessContext";
import { formatDateTime as formatWhen } from "../../../../../shared/lib/formatDate";
import { tableScrollShell, thClass } from "../../../../../shared/lib/classNames";
import { BarButton, ListBar, ListError, PageBar, TableMessage } from "../../../../../shared/ui/ListBar";
import { Alert, Badge, Button, Field, Input, Modal } from "../../../../../shared/ui/ui";
import { btnOutline, btnPrimary, tableHeadClass } from "../../../../../shared/ui/styles";
import { ListWithPanel, RecordPanel } from "../../../../../shared/ui/RecordPanel";
import { rowPanelProps } from "../../../../../shared/ui/rowPanel";
import { useAdminPath } from "../../../../../shared/ui/useAdminPath";

function getErr(err, fallback) {
  return (
    err?.response?.data?.message ||
    (typeof err?.message === "string" ? err.message : null) ||
    fallback
  );
}

/**
 * Maker-checker errors from the backend: 403 = you raised it / over your limit / role can't approve,
 * 409 = someone else is already paying it. Shown as a sticky toast so the reason is readable.
 */
function refundActionError(err, fallback) {
  const msg = getErr(err, fallback);
  const status = Number(err?.status || err?.response?.status || 0);
  if (status === 403) {
    toast.error(`Not allowed: ${msg}`, { duration: 8000, id: "refund-403" });
  } else if (status === 409) {
    toast.error(`Already handled: ${msg}`, { duration: 6000, id: "refund-409" });
  } else {
    toast.error(msg);
  }
}

const shortId = (id) => (id ? `…${String(id).slice(-6)}` : "");

const STATUS = {
  REQUESTED: ["To approve", "warning"],
  PROCESSING: ["Processing", "info"],
  NEEDS_MANUAL: ["Pay by hand", "warning"],
  FAILED: ["Failed", "danger"],
  COMPLETED: ["Done", "success"],
  CANCELLED: ["Cancelled", "neutral"],
};
const STATUSES = [{ id: "", label: "All" }, ...Object.entries(STATUS).map(([id, [label]]) => ({ id, label }))];
const PLACES = { RAZORPAY: "Razorpay", WALLET: "Wallet", OTHER: "Other" };
const DESTINATIONS = [{ id: "", label: "All" }, ...Object.entries(PLACES).map(([id, label]) => ({ id, label }))];
const upper = (value) => String(value || "").toUpperCase();
const placeOf = (row) => upper(row.resolvedDestination || row.destination);
const rupees = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

function StatusBadge({ status }) {
  const [label, tone] = STATUS[upper(status)] || [status || "—", "neutral"];
  return <Badge tone={tone}>{label}</Badge>;
}

export default function RefundsPage() {
  const { canMutate } = useModuleAccess();
  const canAct = canMutate(["refunds"]);
  const ap = useAdminPath();

  const [searchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState({
    page: 1,
    limit: 20,
    status: searchParams.get("status") || "",
    destination: "",
    orderId: searchParams.get("orderId") || "",
  });
  const change = (values) => setQuery((prev) => ({ ...prev, page: 1, ...values }));
  const [actionId, setActionId] = useState(null);
  /** The question on screen: { kind: "approve" | "manual", row, notes }. */
  const [asking, setAsking] = useState(null);
  /** Refund shown beside the list. */
  const [panelId, setPanelId] = useState(searchParams.get("id"));

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listRefundRequests(query);
      const data = res?.data?.data ?? res?.data ?? {};
      const list = Array.isArray(data.items) ? data.items : [];
      setItems(list);
      setTotal(data.pagination?.total ?? list.length);
      setError("");
    } catch (err) {
      setError(getErr(err, "Failed to load refunds"));
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const approve = async (id) => {
    setActionId(id);
    try {
      const res = await approveRefundRequest(id);
      const data = res?.data?.data ?? res?.data ?? {};
      if (data.processed) {
        toast.success(data.channel === "WALLET" ? "Approved. The money is in the customer's wallet." : "Approved. The money is on its way.");
      } else if (data.needsManual) {
        toast.success("Approved. Now pay it by hand, then press Mark paid");
      } else if (data.error) {
        toast.error(`Approved, but the payout failed: ${data.error}`);
      } else {
        toast.success(res?.data?.message || "Approved");
      }
      await load();
    } catch (err) {
      refundActionError(err, "Approve failed");
      await load();
    } finally {
      setActionId(null);
    }
  };

  const retryProcess = async (id) => {
    setActionId(id);
    try {
      await processRefundRequest(id, { force: false });
      toast.success("Refund processed");
      await load();
    } catch (err) {
      refundActionError(err, "Process failed");
      await load();
    } finally {
      setActionId(null);
    }
  };

  const markManual = async (id, notes) => {
    setActionId(id);
    try {
      await markRefundManualComplete(id, { notes });
      toast.success("Marked as paid");
      await load();
    } catch (err) {
      refundActionError(err, "Update failed");
    } finally {
      setActionId(null);
    }
  };

  const answer = () => {
    const { kind, row, notes } = asking;
    setAsking(null);
    if (kind === "approve") approve(row._id);
    else markManual(row._id, notes);
  };

  const panelRow = items.find((row) => row._id === panelId);
  const renderPanel = () => {
    if (!panelRow) return null;
    const row = panelRow;
    const st = upper(row.status);
    return (
      <RecordPanel
        title={`${rupees(row.amount)} refund`}
        subtitle={row.orderId}
        onClose={() => setPanelId(null)}
        footer={
          <Link className={btnOutline} to={ap(`orders?orderId=${encodeURIComponent(row.orderId || "")}`)}>
            Open order
          </Link>
        }
        sections={[
          {
            title: "Refund",
            rows: [
              ["Status", <StatusBadge key="status" status={row.status} />],
              ["Goes to", PLACES[placeOf(row)] || placeOf(row)],
              ["Paid by", row.paymentMode],
              ["Source", row.source],
              ["Created", formatWhen(row.createdAt)],
            ],
          },
          { title: "Reason", text: row.reason },
          { title: "Why it failed", text: row.failureReason },
          {
            title: "People",
            rows: [
              ["Requested by", [row.requestedByRole, shortId(row.requestedBy)].filter(Boolean).join(" ")],
              ["Approved by", row.approvedBy ? `${shortId(row.approvedBy)}${row.selfApproved ? " (own request)" : ""}` : st === "REQUESTED" ? "Needs a second person" : ""],
              ["Approved", row.approvedAt ? formatWhen(row.approvedAt) : ""],
            ],
          },
          {
            title: "References",
            rows: [
              ["Return", row.returnId ? String(row.returnId) : ""],
              ["Razorpay refund", row.razorpayRefundId],
              ["Razorpay payment", row.razorpayPaymentId],
              ["Wallet entry", row.walletTransactionId ? String(row.walletTransactionId) : ""],
            ],
          },
        ]}
      />
    );
  };

  return (
    <div className="text-stone-900">
      <ListBar
        title="Refunds"
        search={{ value: query.orderId, placeholder: "Search order ID", onSearch: (orderId) => change({ orderId }) }}
        fields={[
          { key: "status", label: "Status", type: "select", value: query.status, options: STATUSES },
          { key: "destination", label: "Goes to", type: "select", value: query.destination, options: DESTINATIONS },
        ]}
        onApply={change}
      >
        <BarButton icon={RefreshCw} onClick={load} disabled={loading} aria-label="Refresh" title="Refresh" />
      </ListBar>
      <ListError>{error}</ListError>
      {canAct ? null : <Alert tone="warning">You can look at refunds but not approve them.</Alert>}

      <ListWithPanel panel={renderPanel()}>
        <div className={tableScrollShell}>
          <table className="w-full min-w-[860px] text-left text-[12px]">
            <thead className={tableHeadClass}>
              <tr>
                {["Created", "Order", "Amount", "Goes to", "Status", "Reason"].map((name) => <th key={name} className={thClass}>{name}</th>)}
                <th className={`${thClass} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y divide-border/60 ${loading ? "opacity-60" : ""}`}>
              {!items.length ? (
                <TableMessage columns={7} loading={loading}>
                  {query.orderId || query.status || query.destination ? "No refund matches." : "No refunds yet. Ask for one in the Support room."}
                </TableMessage>
              ) : (
                items.map((row) => {
                  const st = upper(row.status);
                  const busy = actionId === row._id;
                  const canApprove = st === "REQUESTED" || st === "FAILED";
                  const canRetry = st === "FAILED" && ["RAZORPAY", "WALLET"].includes(placeOf(row));
                  const canManual = placeOf(row) === "OTHER" && st === "NEEDS_MANUAL";
                  return (
                    <tr
                      key={row._id}
                      {...rowPanelProps({
                        open: panelId === row._id,
                        onToggle: () => setPanelId((id) => (id === row._id ? null : row._id)),
                        label: `Show refund for order ${row.orderId || ""}`,
                      })}
                    >
                      <td className="whitespace-nowrap text-stone-600">{formatWhen(row.createdAt)}</td>
                      <td>
                        <Link
                          to={ap(`orders?orderId=${encodeURIComponent(row.orderId || "")}`)}
                          className="font-medium whitespace-nowrap text-brand-700 hover:underline"
                          onClick={(event) => event.stopPropagation()}
                        >
                          {row.orderId}
                        </Link>
                        <p className="text-[12px] text-stone-500">{[row.source, row.paymentMode].filter(Boolean).join(", ") || "—"}</p>
                      </td>
                      <td className="font-medium whitespace-nowrap tabular-nums text-stone-900">{rupees(row.amount)}</td>
                      <td className="text-stone-700">{PLACES[placeOf(row)] || placeOf(row) || "—"}</td>
                      <td>
                        <StatusBadge status={row.status} />
                        {row.mine && row.selfBlock ? <p className="mt-0.5 max-w-[260px] text-[12px] text-warning">{row.selfBlock}</p> : st === "REQUESTED" && !row.mine ? <p className="mt-0.5 text-[12px] text-warning">Waiting for approval</p> : null}
                        {row.failureReason ? <p className="mt-0.5 max-w-[200px] text-[12px] text-danger">{row.failureReason}</p> : null}
                      </td>
                      <td className="max-w-[240px] text-stone-600"><span className="line-clamp-2">{row.reason || "—"}</span></td>
                      <td onClick={(event) => event.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          {canRetry ? (
                            <button type="button" className={btnOutline} disabled={busy || !canAct} onClick={() => retryProcess(row._id)}>
                              <RotateCw size={13} aria-hidden /> Try again
                            </button>
                          ) : null}
                          {canApprove ? (
                            <button type="button" className={btnPrimary} disabled={busy || !canAct || Boolean(row.selfBlock)} title={row.selfBlock || undefined} onClick={() => setAsking({ kind: "approve", row })}>
                              <Check size={13} aria-hidden /> {st === "FAILED" ? "Approve again" : "Approve"}
                            </button>
                          ) : null}
                          {canManual ? (
                            <button type="button" className={btnPrimary} disabled={busy || !canAct} onClick={() => setAsking({ kind: "manual", row, notes: "" })}>
                              <Banknote size={13} aria-hidden /> Mark paid
                            </button>
                          ) : null}
                          {!canApprove && !canRetry && !canManual ? <span className="text-stone-400">—</span> : null}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </ListWithPanel>
      <PageBar page={query.page} limit={query.limit} total={total} loading={loading} noun="refunds" onPage={(page) => change({ page })} onLimit={(limit) => change({ limit })} />

      {asking ? (
        <Modal
          title={asking.kind === "approve" ? `Approve ${rupees(asking.row.amount)}?` : `Mark ${rupees(asking.row.amount)} as paid?`}
          description={`Order ${asking.row.orderId || ""}`}
          onClose={() => setAsking(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setAsking(null)}>Cancel</Button>
              <Button onClick={answer}>{asking.kind === "approve" ? "Approve" : "Mark paid"}</Button>
            </>
          }
        >
          {asking.kind === "approve" ? (
            <p className="text-[13px] text-ink-soft">
              {placeOf(asking.row) === "OTHER"
                ? "No money moves now. After this, pay the customer by hand and press Mark paid."
                : placeOf(asking.row) === "WALLET"
                  ? "The money goes to the customer's wallet right away."
                  : placeOf(asking.row) === "RAZORPAY"
                    ? "The money goes back through Razorpay right away."
                    : "The money is sent right away."}
            </p>
          ) : (
            <Field label="Note (optional)" htmlFor="refund-note">
              <Input id="refund-note" value={asking.notes} placeholder="Bank transfer, UPI reference…" onChange={(event) => setAsking({ ...asking, notes: event.target.value })} />
            </Field>
          )}
        </Modal>
      ) : null}
    </div>
  );
}
