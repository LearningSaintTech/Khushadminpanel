import { useEffect, useMemo } from "react";
import { RefreshCw } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { useColumnChoice } from "../../../shared/lib/columnPickerUtils";
import { ColumnPicker } from "../../../shared/ui/ColumnPicker";
import { BarButton, ListBar, ListError, PageBar, TableMessage } from "../../../shared/ui/ListBar";
import { useOrderAgentStatusOptions } from "../context/StatusOptionsContext";
import { ViewModeSelect } from "../context/ViewModeSelect";
import { LINE_CONSISTENCY_TABS, PAYMENT_FILTER_TABS } from "./listFilterUtils";
import {
  ORDER_AGENT_ITEM_COLUMNS,
  ORDER_AGENT_ITEM_COLUMNS_STORAGE_KEY,
  ORDER_AGENT_ORDER_COLUMNS,
  ORDER_AGENT_ORDER_COLUMNS_STORAGE_KEY,
} from "./orderAgentListColumns";
import { renderItemListCell, renderOrderListCell } from "./renderListCells";
import {
  buildProviderSelectOptions,
  buildStatusSelectOptions,
  isStatusValidForSection,
  resolveProviderFromOptions,
  resolveStatusFromOptions,
} from "./statusUrlSync";
import { formatStatusDisplayLabel } from "./statusDisplayLabels";
import { buildOrderAgentListTitle } from "./orderAgentListPageMeta";
import { useOrderAgentFilterOptions } from "./useOrderAgentFilterOptions";
import { useOrderAgentList } from "./useOrderAgentList";

const forSelect = (options) => options.map((o) => ({ id: o.value, label: o.label }));

/** Orders, exchanges and returns. Status and courier live in the address, so menu tabs and links can set them. */
export default function OrderAgentListPage({
  title,
  section = "orders",
  exchangeOnly = false,
  returnOnly = false,
  fixedItemStatus = "",
  showProviderFilter = false,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const statusContext = useOrderAgentStatusOptions();
  const { statusOptions, providerOptions, optionsLoading } = useOrderAgentFilterOptions(section);
  const sectionStatuses = statusContext[section];

  const statusInUrl = fixedItemStatus ? "" : searchParams.get("status") || "";
  const providerInUrl = showProviderFilter ? searchParams.get("provider") || "" : "";
  const status = fixedItemStatus || resolveStatusFromOptions(statusInUrl, sectionStatuses);
  const provider = resolveProviderFromOptions(providerInUrl, providerOptions);

  // Corrects the address when it holds an unknown status, or one written another way.
  useEffect(() => {
    if (optionsLoading) return;
    const unknown = statusInUrl && sectionStatuses.length > 1 && !isStatusValidForSection(statusInUrl, sectionStatuses);
    const nextStatus = unknown ? "" : fixedItemStatus ? "" : status;
    if (nextStatus === statusInUrl && provider === providerInUrl) return;
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextStatus) next.set("status", nextStatus);
      else next.delete("status");
      if (provider) next.set("provider", provider);
      return next;
    }, { replace: true });
  }, [optionsLoading, sectionStatuses, statusInUrl, providerInUrl, fixedItemStatus, status, provider, setSearchParams]);

  // The numbers beside the couriers count items, so a courier list always shows items.
  const forceItemView = Boolean(provider);
  const list = useOrderAgentList({ exchangeOnly, returnOnly, status, provider, forceItemView });
  const { isByOrder, filters } = list;

  const choice = useColumnChoice(
    isByOrder ? ORDER_AGENT_ORDER_COLUMNS_STORAGE_KEY : ORDER_AGENT_ITEM_COLUMNS_STORAGE_KEY,
    isByOrder ? ORDER_AGENT_ORDER_COLUMNS : ORDER_AGENT_ITEM_COLUMNS,
  );

  const fields = useMemo(
    () => [
      ...(fixedItemStatus
        ? []
        : [{
            key: "status",
            label: isByOrder ? "Order status" : "Item status",
            type: "select",
            value: status,
            chip: `Status: ${formatStatusDisplayLabel(status)}`,
            clears: showProviderFilter ? "provider" : undefined,
            options: forSelect(buildStatusSelectOptions(statusOptions, status, formatStatusDisplayLabel(status))),
          }]),
      ...(showProviderFilter
        ? [{ key: "provider", label: "Courier", type: "select", value: provider, clears: "status", options: forSelect(buildProviderSelectOptions(providerOptions.length ? providerOptions : [{ value: "", label: "All couriers" }], provider)) }]
        : []),
      { key: "payment", label: "Payment", type: "select", value: filters.payment, options: forSelect(PAYMENT_FILTER_TABS) },
      ...(isByOrder
        ? [{ key: "lineConsistency", label: "Item statuses in the order", type: "select", value: filters.lineConsistency, options: forSelect(LINE_CONSISTENCY_TABS) }]
        : []),
      { key: "city", label: "City", type: "text", value: filters.city, placeholder: "Delivery city" },
      { key: "dateFrom", label: "From date", type: "date", value: filters.dateFrom },
      { key: "dateTo", label: "To date", type: "date", value: filters.dateTo },
    ],
    [fixedItemStatus, isByOrder, status, statusOptions, showProviderFilter, provider, providerOptions, filters],
  );

  const apply = ({ status: nextStatus, provider: nextProvider, ...rest }) => {
    if (Object.keys(rest).length) list.setFilters(rest);
    if (nextStatus === undefined && nextProvider === undefined) return;
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const [key, value] of [["status", nextStatus], ["provider", nextProvider]]) {
        if (value) next.set(key, value);
        else if (value !== undefined) next.delete(key);
      }
      return next;
    }, { replace: true });
  };

  return (
    <div>
      <ListBar
        title={title || buildOrderAgentListTitle({ section, statusContext, status, provider })}
        lead={forceItemView ? null : <ViewModeSelect />}
        search={{ value: filters.search, placeholder: "Search order, SKU or customer", live: true, onSearch: (search) => list.setFilters({ search }) }}
        fields={fields}
        onApply={apply}
      >
        <ColumnPicker choice={choice} />
        <BarButton icon={RefreshCw} onClick={list.refresh} disabled={list.loading} aria-label="Refresh" title="Refresh" />
      </ListBar>
      <ListError>{list.error}</ListError>
      <div className="list-table overflow-auto">
        <table className="w-full min-w-max text-left">
          <thead>
            <tr>
              {choice.active.map((col) => <th key={col.key}>{col.label}</th>)}
            </tr>
          </thead>
          <tbody className={`divide-y divide-line ${list.loading ? "opacity-60" : ""}`}>
            {list.rows.length ? (
              list.rows.map((row, index) => (
                <tr key={isByOrder ? row.orderId || row._id || index : `${row.orderId}-${row.itemId || index}`}>
                  {choice.active.map((col) => (
                    <td key={col.key}>{isByOrder ? renderOrderListCell(col.key, row) : renderItemListCell(col.key, row)}</td>
                  ))}
                </tr>
              ))
            ) : (
              <TableMessage columns={choice.active.length} loading={list.loading}>{list.error ? "Nothing to show." : "No orders match."}</TableMessage>
            )}
          </tbody>
        </table>
      </div>
      <PageBar page={list.page} limit={list.limit} total={list.total} noun={isByOrder ? "orders" : "items"} onPage={list.setPage} onLimit={list.setLimit} loading={list.loading} />
    </div>
  );
}
