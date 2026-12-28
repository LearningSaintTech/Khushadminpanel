import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ExternalLink, Mail, RefreshCw } from "lucide-react";
import {
  getStaleOrders,
  downloadStaleOrdersPdf,
  downloadStaleOrdersExcel,
  runStaleOrderAlertEmail,
} from "../api/orderApi.js";
import { STALE_COLUMNS_STORAGE_KEY, STALE_ORDER_TABLE_COLUMNS } from "../utils/staleOrdersShared.jsx";
import { useColumnChoice } from "../../../../../shared/lib/columnPickerUtils";
import { tableScrollShell, thClass } from "../../../../../shared/lib/classNames";
import { ColumnPicker } from "../../../../../shared/ui/ColumnPicker";
import { BarButton, IconAction, ListBar, ListError, PageBar, RowActions, TableMessage } from "../../../../../shared/ui/ListBar";
import { tableHeadClass } from "../../../../../shared/ui/styles";
import { Select } from "../../../../../shared/ui/ui";
import { useAdminPath } from "../../../../../shared/ui/useAdminPath";

const getBackendErrorMessages = (err, fallback) => {
  const data = err?.response?.data ?? {};
  const messages = [];
  const push = (value) => {
    if (!value) return;
    const str = String(value).trim();
    if (str && !messages.includes(str)) messages.push(str);
  };
  if (typeof err === "string") push(err);
  push(data?.message);
  push(err?.message);
  if (messages.length === 0 && fallback) push(fallback);
  return messages;
};

const HOURS = [24, 48, 72].map((h) => ({ id: String(h), label: `${h} hours` }));
const SEARCH_IN = ["orderId", "sku", "customerName", "phone", "city", "deliveryType"];
const FILES = {
  pdf: { name: "PDF", ending: "pdf", get: downloadStaleOrdersPdf },
  excel: { name: "Excel", ending: "xlsx", get: downloadStaleOrdersExcel },
};

/** Confirmed order lines nobody has started on for longer than the chosen time. */
export default function StaleOrdersPage() {
  const navigate = useNavigate();
  const ap = useAdminPath();
  const [rows, setRows] = useState([]);
  const [matched, setMatched] = useState({ total: 0, cut: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [hours, setHours] = useState(24);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const choice = useColumnChoice(STALE_COLUMNS_STORAGE_KEY, STALE_ORDER_TABLE_COLUMNS);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getStaleOrders(hours);
      const payload = res?.data?.data ?? res?.data ?? res;
      const list = Array.isArray(payload?.rows) ? payload.rows : [];
      setRows(list);
      setMatched({ total: payload?.totalMatched ?? list.length, cut: Boolean(payload?.truncated) });
      setError("");
    } catch (err) {
      setError(getBackendErrorMessages(err, "Failed to load stale orders")[0]);
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [hours]);

  useEffect(() => {
    load();
  }, [load]);

  const shown = useMemo(() => {
    const words = search.toLowerCase();
    if (!words) return rows;
    return rows.filter((row) => SEARCH_IN.some((field) => String(row[field] || "").toLowerCase().includes(words)));
  }, [rows, search]);

  const download = async (kind) => {
    const file = FILES[kind];
    const failed = `Could not make the ${file.name} file`;
    setBusy(kind);
    try {
      const blob = await file.get(hours);
      if (!(blob instanceof Blob)) throw new Error(failed);
      if (blob.type.includes("json")) {
        let message = failed;
        try {
          message = JSON.parse(await blob.text())?.message || failed;
        } catch {
          /* keep the general message */
        }
        throw new Error(message);
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `stale-orders-${hours}h.${file.ending}`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success(`${file.name} downloaded`);
    } catch (err) {
      toast.error(getBackendErrorMessages(err, failed)[0]);
    } finally {
      setBusy("");
    }
  };

  const sendEmail = async () => {
    try {
      setBusy("email");
      const res = await runStaleOrderAlertEmail(hours);
      const data = res?.data?.data ?? res?.data ?? res;
      if (data?.emailSent) {
        const count = data?.recipientCount ?? data?.recipients?.length ?? 0;
        const partial = data?.emailPartialFailure;
        toast.success(
          partial
            ? `Stale alert sent to ${count - (data?.failedRecipients?.length ?? 0)}/${count} recipients`
            : `Stale order alert email sent to ${count || "all"} recipient(s)`,
        );
      } else if (data?.skippedReason === "no_stale_orders") {
        toast.success("No stale orders, so no email was sent");
      } else if (data?.skippedReason === "no_recipients") {
        toast.error("Set STALE_ORDER_ALERT_EMAIL_TO on the server (comma-separated emails)");
      } else {
        toast.error(data?.emailError || "Could not send stale order alert email");
      }
    } catch (err) {
      toast.error(getBackendErrorMessages(err, "Could not send stale order alert email")[0]);
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="text-stone-900">
      <ListBar
        title={`Stale orders, confirmed for more than ${hours} hours`}
        search={{
          value: search,
          placeholder: "Search order, SKU, customer or phone",
          live: true,
          onSearch: (text) => {
            setSearch(text);
            setPage(1);
          },
        }}
        fields={[{ key: "hours", label: "Waiting longer than", type: "select", value: String(hours), none: "24", options: HOURS, wide: true }]}
        onApply={(values) => {
          setHours(Number(values.hours) || 24);
          setPage(1);
        }}
      >
        <ColumnPicker choice={choice} />
        <Select className="w-32" value="" disabled={Boolean(busy) || loading} onChange={(event) => download(event.target.value)} aria-label="Download">
          <option value="" hidden>{FILES[busy] ? "Preparing…" : "Download"}</option>
          <option value="pdf">PDF</option>
          <option value="excel">Excel</option>
        </Select>
        <BarButton icon={Mail} onClick={sendEmail} disabled={Boolean(busy) || loading} title="Email this list as a PDF to the people set up for it">
          {busy === "email" ? "Sending…" : "Email report"}
        </BarButton>
        <BarButton icon={RefreshCw} onClick={load} disabled={loading} aria-label="Refresh" title="Refresh" />
      </ListBar>
      <ListError>{error}</ListError>
      {matched.cut ? (
        <p className="text-[12px] text-stone-600">Showing the first {rows.length} of {matched.total}. The download has all of them.</p>
      ) : null}
      <div className={tableScrollShell}>
        <table className="w-full min-w-[880px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              {choice.active.map((col) => <th key={col.key} className={`${thClass} whitespace-nowrap ${col.headerClass || ""}`}>{col.label}</th>)}
              <th className={`${thClass} w-20 text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className={`divide-y divide-border/60 ${loading ? "opacity-60" : ""}`}>
            {!shown.length ? (
              <TableMessage columns={choice.active.length + 1} loading={loading}>{search ? "No order matches." : "No stale orders."}</TableMessage>
            ) : (
              shown.slice((page - 1) * limit, page * limit).map((row, index) => (
                <tr key={`${row.orderId}-${row.sku}-${index}`}>
                  {choice.active.map((col) => (
                    <td
                      key={col.key}
                      className={col.cellClass || ""}
                      title={col.key === "sku" || col.key === "customerName" ? String(col.render(row) ?? "") : undefined}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                  <td>
                    <RowActions>
                      <IconAction
                        icon={ExternalLink}
                        label="Open order"
                        disabled={!row.orderId}
                        onClick={() => navigate(`${ap("orders")}?open=${encodeURIComponent(row.orderId)}`)}
                      />
                    </RowActions>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <PageBar
        page={page}
        limit={limit}
        total={shown.length}
        loading={loading}
        noun="order lines"
        onPage={setPage}
        onLimit={(n) => {
          setLimit(n);
          setPage(1);
        }}
      />
    </div>
  );
}
