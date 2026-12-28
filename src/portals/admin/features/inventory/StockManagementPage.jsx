import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { Check, Copy, PackagePlus } from "lucide-react";
import { getWarehouses, getWarehouseStock } from "../warehouses/warehousesApi";
import { BarButton, ListBar, ListError, PageBar, TableMessage } from "../../../../shared/ui/ListBar";
import { Badge, Button, Input, Select } from "../../../../shared/ui/ui";
import { loadAllPages } from "../../../../shared/ui/useFullList";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { StockUpdateModal } from "./StockUpdateModal";
import { errorMessage, moveStock, stockRows } from "./warehouseStockShared";

const LOW = 10;
const LAST_WAREHOUSE_KEY = "warehouseStockLastWarehouse";

const loadWarehouses = async () => {
  const rows = await loadAllPages(async (page, size) => {
    const data = (await getWarehouses(page, size, ""))?.data || {};
    return data.data || data.warehouses || data.items;
  });
  return rows.map((row) => ({ id: String(row._id), name: row.name || "Unnamed", label: [row.name, row.address?.city].filter(Boolean).join(", ") }));
};

function lastWarehouse() {
  try {
    return localStorage.getItem(LAST_WAREHOUSE_KEY);
  } catch {
    return null;
  }
}

/** The server looks up product names and SKUs separately, so try the name first. */
async function findStock(warehouseId, { page, limit, search }) {
  const byName = stockRows(await getWarehouseStock(warehouseId, page, limit, { itemSearch: search, skuSearch: "" }));
  if (!search || byName.total) return byName;
  return stockRows(await getWarehouseStock(warehouseId, page, limit, { itemSearch: "", skuSearch: search }));
}

function CopySku({ sku }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(sku);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy. Select the SKU and copy it.");
    }
  };
  const IconTag = copied ? Check : Copy;
  return (
    <button type="button" onClick={copy} className="text-stone-400 hover:text-brand-700" title="Copy SKU" aria-label={`Copy SKU ${sku}`}>
      <IconTag size={13} aria-hidden />
    </button>
  );
}

function MoveStock({ warehouseId, sku, onMoved }) {
  const [quantity, setQuantity] = useState("");
  const [busy, setBusy] = useState("");
  const ready = Number(quantity) > 0;

  const move = async (way) => {
    setBusy(way);
    const done = await moveStock(warehouseId, sku, way === "in" ? Number(quantity) : -Number(quantity));
    if (done) {
      setQuantity("");
      await onMoved();
    }
    setBusy("");
  };

  return (
    <form
      className="flex items-center justify-end gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        if (ready && !busy) move("in");
      }}
    >
      <span className="w-20">
        <Input type="number" min={1} step={1} value={quantity} placeholder="Qty" aria-label={`Quantity to move of ${sku}`} onChange={(event) => setQuantity(event.target.value)} />
      </span>
      <Button type="submit" size="sm" loading={busy === "in"} disabled={!ready || Boolean(busy)} title="Move from central stock to this warehouse">Add</Button>
      <Button size="sm" variant="secondary" loading={busy === "out"} disabled={!ready || Boolean(busy)} onClick={() => move("out")} title="Move back to central stock">Return</Button>
    </form>
  );
}

export default function WarehouseStock() {
  const { state } = useLocation();
  const [warehouses, setWarehouses] = useState(null);
  const [warehouseId, setWarehouseId] = useState("");
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);
  const [query, setQuery] = useState({ page: 1, limit: 50, search: "" });
  const change = (values) => setQuery((prev) => ({ ...prev, page: 1, ...values }));

  useEffect(() => {
    let current = true;
    loadWarehouses()
      .then((list) => {
        if (!current) return;
        const first = [state?.warehouseId, lastWarehouse()].find((id) => list.some((w) => w.id === id)) || list[0]?.id || "";
        setWarehouses(list);
        setWarehouseId(first);
        if (!first) setLoading(false);
      })
      .catch((err) => {
        if (!current) return;
        setWarehouses([]);
        setError(errorMessage(err));
        setLoading(false);
      });
    return () => {
      current = false;
    };
  }, [state?.warehouseId]);

  const load = useCallback(async () => {
    if (!warehouseId) return;
    setLoading(true);
    try {
      const found = await findStock(warehouseId, query);
      setRows(found.rows);
      setTotal(found.total);
      setError("");
    } catch (err) {
      setRows([]);
      setTotal(0);
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [warehouseId, query]);

  useEffect(() => {
    load();
  }, [load]);

  const pickWarehouse = (id) => {
    setRows([]);
    setWarehouseId(id);
    change({});
    try {
      localStorage.setItem(LAST_WAREHOUSE_KEY, id);
    } catch {
      /* private window: the choice is not remembered */
    }
  };

  const warehouse = warehouses?.find((w) => w.id === warehouseId);
  return (
    <div className="text-stone-900">
      <ListBar
        title="Warehouse stock"
        lead={
          <span className="w-full sm:w-60">
            <Select value={warehouseId} disabled={!warehouses?.length} onChange={(event) => pickWarehouse(event.target.value)} aria-label="Warehouse">
              {warehouses?.length ? null : <option value="">{warehouses ? "No warehouses" : "Loading…"}</option>}
              {(warehouses || []).map((w) => <option key={w.id} value={w.id}>{w.label}</option>)}
            </Select>
          </span>
        }
        search={{ value: query.search, placeholder: "Search product or SKU", onSearch: (search) => change({ search }), live: true }}
      >
        <BarButton icon={PackagePlus} disabled={!warehouse} onClick={() => setUpdating(true)}>Update stock</BarButton>
      </ListBar>
      <ListError>{error}</ListError>
      <div className={tableScrollShell}>
        <table className={`w-full min-w-[760px] text-[12px] transition-opacity ${loading && rows.length ? "opacity-60" : ""}`}>
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Product</th>
              <th className={thClass}>SKU</th>
              <th className={`${thClass} w-36`}>In this warehouse</th>
              <th className={`${thClass} w-28`}>Central stock</th>
              <th className={`${thClass} w-60 text-right`}>Move stock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {!rows.length ? (
              <TableMessage columns={5} loading={loading}>
                {query.search ? "No product or SKU matches your search." : "No stock here yet. Use Update stock to add some."}
              </TableMessage>
            ) : (
              rows.map((row) => {
                const quantity = Number(row.quantity) || 0;
                return (
                  <tr key={row._id || row.sku}>
                    <td className="font-medium text-stone-900">{row.productName && row.productName !== row.sku ? row.productName : "—"}</td>
                    <td><span className="inline-flex items-center gap-1.5 text-stone-700">{row.sku} <CopySku sku={row.sku} /></span></td>
                    <td>
                      <span className="inline-flex items-center gap-2 font-semibold text-stone-900 tabular-nums">
                        {quantity} {quantity < LOW ? <Badge tone="danger">Low</Badge> : null}
                      </span>
                    </td>
                    <td className="text-stone-600 tabular-nums">{row.centralStock ?? "—"}</td>
                    <td><MoveStock key={`${warehouseId}-${row.sku}`} warehouseId={warehouseId} sku={row.sku} onMoved={load} /></td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <PageBar page={query.page} limit={query.limit} limits={[25, 50, 100]} total={total} loading={loading} noun="SKUs" onPage={(page) => change({ page })} onLimit={(limit) => change({ limit })} />
      {updating && warehouse ? <StockUpdateModal warehouse={warehouse} pageRows={rows} onDone={load} onClose={() => setUpdating(false)} /> : null}
    </div>
  );
}
