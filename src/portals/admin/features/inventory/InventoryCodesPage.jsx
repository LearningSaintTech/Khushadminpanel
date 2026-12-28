import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Layers } from "lucide-react";
import { deleteInventoryCode, getAllInventoryCodes, INVENTORY_CODE_TYPES } from "./inventoryCodeApi";
import {
  BarButton,
  CreateButton,
  DeleteAction,
  EditAction,
  ListBar,
  ListError,
  OnOff,
  PageBar,
  RowActions,
  TableMessage,
} from "../../../../shared/ui/ListBar";
import { useAdminPath } from "../../../../shared/ui/useAdminPath";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { ACTIVE_OPTIONS as STATUSES } from "../../../../shared/ui/listOptions";

const TYPE_LABELS = { CATEGORY: "Category", FIT: "Fit", COLOR: "Colour", SECTION: "Section" };
const TYPES = [{ id: "", label: "All" }, ...INVENTORY_CODE_TYPES.map((id) => ({ id, label: TYPE_LABELS[id] || id }))];
export default function InventoryCodes() {
  const navigate = useNavigate();
  const ap = useAdminPath();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState({ page: 1, limit: 20, search: "", type: "", status: "" });
  const change = (values) => setQuery((prev) => ({ ...prev, page: 1, ...values }));

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAllInventoryCodes({
        page: query.page,
        limit: query.limit,
        type: query.type || undefined,
        search: query.search || undefined,
        ...(query.status ? { isActive: query.status === "true" } : {}),
      });
      const list = res?.data?.items ?? [];
      setRows(list);
      setTotal(res?.data?.pagination?.total ?? list.length);
      setError("");
    } catch (err) {
      setError((typeof err === "string" ? err : err?.message) || "Could not load inventory codes");
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (row) => {
    if (!window.confirm(`Delete the code "${row.code}" (${row.name}) permanently?`)) return;
    try {
      await deleteInventoryCode(row._id);
      if (rows.length === 1 && query.page > 1) change({ page: query.page - 1 });
      else await load();
    } catch (err) {
      setError((typeof err === "string" ? err : err?.message) || "Failed to delete code");
    }
  };

  return (
    <div className="text-stone-900">
      <ListBar
        title="Inventory codes"
        search={{ value: query.search, placeholder: "Search code or name", onSearch: (search) => change({ search }), live: true }}
        fields={[
          { key: "type", label: "Type", type: "select", value: query.type, options: TYPES },
          { key: "status", label: "Status", type: "select", value: query.status, options: STATUSES },
        ]}
        onApply={change}
      >
        <BarButton icon={Layers} onClick={() => navigate(ap("inventory-codes/sku-formula"))}>SKU formula</BarButton>
        <CreateButton onClick={() => navigate(ap("inventory-codes/create"))}>Add code</CreateButton>
      </ListBar>
      <ListError>{error}</ListError>
      <div className={tableScrollShell}>
        <table className="w-full min-w-[600px] text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={`${thClass} w-32`}>Type</th>
              <th className={`${thClass} w-32`}>Code</th>
              <th className={thClass}>Name</th>
              <th className={`${thClass} w-20`}>Order</th>
              <th className={`${thClass} w-28`}>Status</th>
              <th className={`${thClass} w-24 text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading || !rows.length ? (
              <TableMessage columns={6} loading={loading}>{query.search || query.type || query.status ? "No code matches." : "No codes yet."}</TableMessage>
            ) : (
              rows.map((row) => (
                <tr key={row._id}>
                  <td className="text-stone-600">{TYPE_LABELS[row.type] || row.type}</td>
                  <td className="font-semibold text-stone-900">{row.code}</td>
                  <td className="text-stone-800">
                    {row.name}
                    {row.remarks ? <p className="text-[12px] text-amber-700">{row.remarks}</p> : null}
                  </td>
                  <td className="text-stone-600 tabular-nums">{row.sortOrder ?? 0}</td>
                  <td><OnOff on={row.isActive} /></td>
                  <td>
                    <RowActions>
                      <EditAction label="Edit code" onClick={() => navigate(ap(`inventory-codes/edit/${row._id}`))} />
                      <DeleteAction label="Delete code" onClick={() => remove(row)} />
                    </RowActions>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <PageBar page={query.page} limit={query.limit} total={total} loading={loading} noun="codes" onPage={(page) => change({ page })} onLimit={(limit) => change({ limit })} />
    </div>
  );
}
