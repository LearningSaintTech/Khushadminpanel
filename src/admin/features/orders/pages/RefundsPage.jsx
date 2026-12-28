import React, { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  RefreshCw,
  Search,
  Wallet,
  CreditCard,
  HandCoins,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import {
  listRefundRequests,
  processRefundRequest,
  approveRefundRequest,
  markRefundManualComplete,
} from "../api/refundApi.js";
import { useAdminPanelBasePath } from "../../../../context/AdminPanelBasePathContext";
import { useModuleAccess } from "../../../../hooks/useModuleAccess";
import {
  PageToolbar,
  LoadingBlock,
  EmptyBlock,
  PaginationBar,
  tableScrollShell,
  fieldClass,
  btnPrimary,
  btnOutline,
} from "../../../components/notifications/notificationsShared";
import { FilterChips } from "../../../ui/FilterChips";
import { ListActions } from "../../../ui/ListActions";
import { ListWithPanel, RecordPanel } from "../../../ui/RecordPanel";
import { rowPanelProps } from "../../../ui/rowPanel";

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

function StatusBadge({ status }) {
  const s = String(status || "").toUpperCase();
  const map = {
    REQUESTED: "bg-sky-50 text-sky-800 border-sky-200",
    PROCESSING: "bg-amber-50 text-amber-800 border-amber-200",
    COMPLETED: "bg-success-bg text-success border-success/30",
    FAILED: "bg-danger-bg text-danger border-danger/30",
    NEEDS_MANUAL: "bg-violet-50 text-violet-800 border-violet-200",
    CANCELLED: "bg-canvas-muted text-stone-600 border-border",
  };
  return (
    <span
      className={`inline-flex rounded-md border px-1.5 py-0.5 text-[12px] font-semibold uppercase ${
        map[s] || "bg-canvas-muted text-stone-700 border-border"
      }`}
    >
      {s || "—"}
    </span>
  );
}

function DestIcon({ dest }) {
  const d = String(dest || "").toUpperCase();
  if (d === "RAZORPAY") return <CreditCard size={12} className="text-brand-600" />;
  if (d === "WALLET") return <Wallet size={12} className="text-success" />;
  if (d === "OTHER") return <HandCoins size={12} className="text-violet-600" />;
  return null;
}

function formatWhen(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return String(iso);
  }
}

const REFUND_CHIPS = [
  { key: "", label: "All" },
  { key: "REQUESTED", label: "To approve" },
  { key: "PROCESSING", label: "Processing" },
  { key: "NEEDS_MANUAL", label: "Needs manual payout" },
  { key: "FAILED", label: "Failed" },
  { key: "COMPLETED", label: "Done" },
];

export default function RefundsPage() {
  const basePath = useAdminPanelBasePath();
  const { canMutate } = useModuleAccess();
  const canAct = canMutate(["refunds"]);
  const ap = useCallback(
    (suffix) =>
      `${basePath}/${String(suffix || "").replace(/^\/+/, "")}`.replace(/\/+/g, "/"),
    [basePath]
  );

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [destination, setDestination] = useState("");
  const [orderId, setOrderId] = useState(searchParams.get("orderId") || "");
  const [actionId, setActionId] = useState(null);
  /** Refund shown beside the list. */
  const [panelId, setPanelId] = useState(searchParams.get("id"));

  const fetchList = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await listRefundRequests({
          page,
          limit: pagination.limit || 20,
          status,
          destination,
          orderId: orderId.trim(),
        });
        const data = res?.data?.data ?? res?.data ?? {};
        setItems(Array.isArray(data.items) ? data.items : []);
        setPagination(
          data.pagination || {
            page,
            limit: 20,
            total: 0,
            totalPages: 1,
          }
        );
      } catch (err) {
        toast.error(getErr(err, "Failed to load refunds"));
        setItems([]);
      } finally {
        setLoading(false);
      }
    },
    [status, destination, orderId, pagination.limit]
  );

  useEffect(() => {
    fetchList(1);
  }, [status, destination]); // eslint-disable-line react-hooks/exhaustive-deps

  const onSearch = (e) => {
    e.preventDefault();
    fetchList(1);
  };

  const approve = async (id) => {
    if (
      !window.confirm(
        "Approve this refund? Razorpay/wallet will process now; other source will wait for Mark done."
      )
    ) {
      return;
    }
    setActionId(id);
    try {
      const res = await approveRefundRequest(id);
      const data = res?.data?.data ?? res?.data ?? {};
      if (data.processed) {
        toast.success(`Approved — refunded via ${data.channel || "channel"}`);
      } else if (data.needsManual) {
        toast.success("Approved — complete other-source payout, then Mark done");
      } else if (data.error) {
        toast.error(`Approved but payout failed: ${data.error}`);
      } else {
        toast.success(res?.data?.message || "Approved");
      }
      await fetchList(pagination.page || 1);
    } catch (err) {
      refundActionError(err, "Approve failed");
      await fetchList(pagination.page || 1);
    } finally {
      setActionId(null);
    }
  };

  const retryProcess = async (id) => {
    setActionId(id);
    try {
      await processRefundRequest(id, { force: false });
      toast.success("Refund processed");
      await fetchList(pagination.page || 1);
    } catch (err) {
      refundActionError(err, "Process failed");
      await fetchList(pagination.page || 1);
    } finally {
      setActionId(null);
    }
  };

  const markManual = async (id) => {
    const notes = window.prompt(
      "Optional note for other-source refund (bank transfer, UPI, etc.)"
    );
    if (notes === null) return;
    setActionId(id);
    try {
      await markRefundManualComplete(id, { notes });
      toast.success("Marked completed (other source)");
      await fetchList(pagination.page || 1);
    } catch (err) {
      toast.error(getErr(err, "Update failed"));
    } finally {
      setActionId(null);
    }
  };

  const panelRow = items.find((row) => row._id === panelId);
  const renderPanel = () => {
    if (!panelRow) return null;
    const row = panelRow;
    const st = String(row.status || "").toUpperCase();
    return (
      <RecordPanel
        title={`₹${Number(row.amount || 0).toLocaleString("en-IN")} refund`}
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
              ["Goes to", row.resolvedDestination || row.destination],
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
              ["Approved by", row.approvedBy ? shortId(row.approvedBy) : st === "REQUESTED" ? "Needs a second person" : ""],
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
      <h1 className="sr-only">Refunds</h1>

      {!canAct ? (
        <div className="mb-2 rounded-xl border border-warning/30 bg-warning/10 px-3 py-2 text-[12px] text-stone-800">
          View-only Refunds — Approve / Mark done are disabled.
        </div>
      ) : null}

      <form
        onSubmit={onSearch}
        className="list-bar flex flex-wrap items-center gap-2"
      >
        <input
          className={`${fieldClass} !w-52`}
          value={orderId}
          onChange={(e) => setOrderId(e.target.value)}
          placeholder="Order ID"
          aria-label="Order ID"
        />
        <FilterChips options={REFUND_CHIPS} value={status} onChange={setStatus} label="Status" />
        <div className="ml-auto">
          <select
            aria-label="Destination"
            className={fieldClass}
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
          >
            <option value="">All destinations</option>
            <option value="RAZORPAY">Razorpay</option>
            <option value="WALLET">Wallet</option>
            <option value="OTHER">Other source</option>
          </select>
        </div>
        <button type="submit" className={btnPrimary}>
          <Search size={12} />
          Search
        </button>
        <ListActions>
          <button
            type="button"
            className={btnOutline}
            onClick={() => fetchList(pagination.page || 1)}
            disabled={loading}
          >
            <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </ListActions>
      </form>

      {loading ? (
        <LoadingBlock />
      ) : items.length === 0 ? (
        <EmptyBlock message="No refund requests yet. Send one from Support Room → Refund." />
      ) : (
        <ListWithPanel panel={renderPanel()}>
        <div className={tableScrollShell}>
          <table className="w-full text-left text-[12px]">
            <thead className="sticky top-0 z-10 border-b border-border bg-canvas-muted text-[12px] font-semibold uppercase tracking-wide text-stone-500">
              <tr>
                <th className="px-2 py-1.5">Created</th>
                <th className="px-2 py-1.5">Order</th>
                <th className="px-2 py-1.5">Amount</th>
                <th className="px-2 py-1.5">Channel</th>
                <th className="px-2 py-1.5">Status</th>
                <th className="px-2 py-1.5">Reason</th>
                <th className="px-2 py-1.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((row) => {
                const dest = row.resolvedDestination || row.destination || "—";
                const st = String(row.status || "").toUpperCase();
                const busy = actionId === String(row._id);
                const canApprove = st === "REQUESTED" || st === "FAILED";
                const canRetry =
                  st === "FAILED" &&
                  ["RAZORPAY", "WALLET"].includes(String(dest).toUpperCase());
                const canManual =
                  String(dest).toUpperCase() === "OTHER" && st === "NEEDS_MANUAL";
                return (
                  <tr
                    key={row._id}
                    {...rowPanelProps({
                      open: panelId === row._id,
                      onToggle: () => setPanelId((id) => (id === row._id ? null : row._id)),
                      label: `Show refund for order ${row.orderId || ""}`,
                    })}
                  >
                    <td className="whitespace-nowrap px-2 py-1.5 text-[12px] text-stone-600">
                      {formatWhen(row.createdAt)}
                    </td>
                    <td className="px-2 py-1.5">
                      <Link
                        to={ap(
                          `orders?orderId=${encodeURIComponent(row.orderId || "")}`
                        )}
                        className="font-mono text-[12px] text-brand-700 hover:underline"
                      >
                        {row.orderId}
                      </Link>
                      <div className="mt-0.5 text-[12px] text-stone-400">
                        {row.source || "—"} · pay {row.paymentMode || "—"}
                      </div>
                    </td>
                    <td className="px-2 py-1.5 font-medium text-stone-900">
                      ₹{Number(row.amount || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-2 py-1.5">
                      <span className="inline-flex items-center gap-1 text-[12px] font-medium text-stone-700">
                        <DestIcon dest={dest} />
                        {dest}
                      </span>
                    </td>
                    <td className="px-2 py-1.5">
                      <StatusBadge status={row.status} />
                      {st === "REQUESTED" ? (
                        <p className="mt-0.5 text-[12px] text-amber-700">Needs a second person</p>
                      ) : null}
                      {row.failureReason ? (
                        <p className="mt-1 max-w-[160px] text-[12px] text-danger">
                          {row.failureReason}
                        </p>
                      ) : null}
                    </td>
                    <td className="max-w-[200px] px-2 py-1.5 text-stone-600">
                      <span className="line-clamp-3">{row.reason}</span>
                    </td>
                    <td className="px-2 py-1.5">
                      <div className="flex flex-col gap-1">
                        {canApprove ? (
                          <button
                            type="button"
                            className={btnPrimary}
                            disabled={busy || !canAct}
                            onClick={() => approve(row._id)}
                          >
                            {busy ? "…" : st === "FAILED" ? "Re-approve" : "Approve"}
                          </button>
                        ) : null}
                        {canRetry ? (
                          <button
                            type="button"
                            className={btnOutline}
                            disabled={busy || !canAct}
                            onClick={() => retryProcess(row._id)}
                          >
                            {busy ? "…" : "Retry"}
                          </button>
                        ) : null}
                        {canManual ? (
                          <button
                            type="button"
                            className={btnOutline}
                            disabled={busy || !canAct}
                            onClick={() => markManual(row._id)}
                          >
                            Mark done
                          </button>
                        ) : null}
                        {!canApprove && !canRetry && !canManual ? (
                          <span className="text-[12px] text-stone-400">—</span>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </ListWithPanel>
      )}

      <PaginationBar
        page={pagination.page}
        totalPages={pagination.totalPages}
        disabled={loading}
        onPage={(p) => fetchList(p)}
      />
    </div>
  );
}
