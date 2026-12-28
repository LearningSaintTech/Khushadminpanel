import { useCallback, useEffect, useRef, useState } from "react";
import { getOrderAgentOrders, getProcessingOrderItems } from "./orderAgentListApi";
import { VIEW_ORDER, useViewMode } from "../context/ViewModeContext";
import { apiErrMessage, paymentFilterToQuery, unwrapApiData } from "./listFilterUtils";

const NO_FILTERS = { search: "", city: "", dateFrom: "", dateTo: "", payment: "", lineConsistency: "" };

/** Loads one page of orders or items. `status` and `provider` come from the address; the rest is kept here. */
export function useOrderAgentList({ exchangeOnly = false, returnOnly = false, status = "", provider = "", forceItemView = false }) {
  const { viewMode } = useViewMode();
  const isByOrder = viewMode === VIEW_ORDER && !forceItemView;

  const [filters, setAllFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [result, setResult] = useState({ rows: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Another tab, status or view starts again from the first page.
  const listKey = [exchangeOnly, returnOnly, status, provider, isByOrder].join("|");
  const [shownKey, setShownKey] = useState(listKey);
  if (shownKey !== listKey) {
    setShownKey(listKey);
    setPage(1);
    setResult({ rows: [], total: 0 });
  }

  const turnRef = useRef(0);
  const refresh = useCallback(async () => {
    const turn = ++turnRef.current;
    setLoading(true);
    setError(null);
    const { paymentStatus, paymentMode } = paymentFilterToQuery(filters.payment);
    const query = {
      page,
      limit,
      search: filters.search.trim(),
      startDate: filters.dateFrom || undefined,
      endDate: filters.dateTo || undefined,
      paymentStatus: paymentStatus || undefined,
      paymentMode: paymentMode || undefined,
      city: filters.city.trim() || undefined,
      exchangeOnly,
      returnOnly,
    };
    try {
      const res = isByOrder
        ? await getOrderAgentOrders({ ...query, orderStatus: status || undefined, itemStatusConsistency: filters.lineConsistency || undefined })
        : await getProcessingOrderItems({ ...query, itemStatus: status || undefined, shippingProvider: provider || undefined });
      if (turn !== turnRef.current) return;
      const payload = unwrapApiData(res);
      const rows = isByOrder ? payload.orders : payload.items;
      setResult({ rows: Array.isArray(rows) ? rows : [], total: payload.pagination?.total ?? 0 });
    } catch (err) {
      if (turn !== turnRef.current) return;
      setError(apiErrMessage(err, "Failed to load orders"));
      setResult({ rows: [], total: 0 });
    } finally {
      if (turn === turnRef.current) setLoading(false);
    }
  }, [isByOrder, page, limit, filters, status, provider, exchangeOnly, returnOnly]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    isByOrder,
    ...result,
    loading,
    error,
    page,
    setPage,
    limit,
    setLimit: (next) => {
      setLimit(next);
      setPage(1);
    },
    filters,
    setFilters: (changed) => {
      setAllFilters((prev) => ({ ...prev, ...changed }));
      setPage(1);
    },
    refresh,
  };
}
