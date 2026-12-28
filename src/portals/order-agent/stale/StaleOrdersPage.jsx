import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useColumnChoice } from "../../../shared/lib/columnPickerUtils";
import { ColumnPicker } from "../../../shared/ui/ColumnPicker";
import { BarButton, ListBar, ListError, PageBar, TableMessage } from "../../../shared/ui/ListBar";
import { useOrderAgentStatusOptions } from "../context/StatusOptionsContext";
import { apiErrMessage, unwrapApiData } from "../list/listFilterUtils";
import { getStaleOrdersList } from "../list/orderAgentListApi";
import { ORDER_AGENT_STALE_COLUMNS } from "../list/orderAgentListColumns";
import { renderStaleCell } from "../list/renderListCells";

const STALE_COLUMNS_STORAGE_KEY = "khush_order_agent_stale_visible_columns";

/** Confirmed orders nobody has worked on for longer than the chosen time. */
export default function StaleOrdersPage() {
  const { staleThresholdHours } = useOrderAgentStatusOptions();
  const usualHours = staleThresholdHours ?? 24;
  const [chosenHours, setChosenHours] = useState(null);
  const hours = chosenHours ?? usualHours;
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const choice = useColumnChoice(STALE_COLUMNS_STORAGE_KEY, ORDER_AGENT_STALE_COLUMNS);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = unwrapApiData(await getStaleOrdersList({ hours }));
      setRows(Array.isArray(payload.rows) ? payload.rows : []);
    } catch (err) {
      setError(apiErrMessage(err, "Failed to load late orders"));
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
    return rows.filter((row) => ["orderId", "sku", "customerName", "city"].some((f) => String(row[f] || "").toLowerCase().includes(words)));
  }, [rows, search]);

  const hourOptions = [...new Set([usualHours, 24, 36, 48, 72])].sort((a, b) => a - b).map((h) => ({ id: String(h), label: `${h} hours` }));

  return (
    <div>
      <ListBar
        title={`Late orders, confirmed for more than ${hours} hours`}
        search={{ value: search, placeholder: "Search order, SKU, customer or city", live: true, onSearch: (text) => { setSearch(text); setPage(1); } }}
        fields={[{ key: "hours", label: "Waiting longer than", type: "select", value: String(hours), none: String(usualHours), options: hourOptions }]}
        onApply={(values) => {
          setChosenHours(Number(values.hours));
          setPage(1);
        }}
      >
        <ColumnPicker choice={choice} />
        <BarButton icon={RefreshCw} onClick={load} disabled={loading} aria-label="Refresh" title="Refresh" />
      </ListBar>
      <ListError>{error}</ListError>
      <div className="list-table overflow-auto">
        <table className="w-full min-w-max text-left">
          <thead>
            <tr>
              {choice.active.map((col) => <th key={col.key}>{col.label}</th>)}
            </tr>
          </thead>
          <tbody className={`divide-y divide-line ${loading ? "opacity-60" : ""}`}>
            {shown.length ? (
              shown.slice((page - 1) * limit, page * limit).map((row, index) => (
                <tr key={`${row.orderId}-${row.sku}-${index}`}>
                  {choice.active.map((col) => <td key={col.key}>{renderStaleCell(col.key, row)}</td>)}
                </tr>
              ))
            ) : (
              <TableMessage columns={choice.active.length} loading={loading}>{search ? "No order matches." : "No late orders."}</TableMessage>
            )}
          </tbody>
        </table>
      </div>
      <PageBar page={page} limit={limit} total={shown.length} noun="items" onPage={setPage} onLimit={(n) => { setLimit(n); setPage(1); }} loading={loading} />
    </div>
  );
}
