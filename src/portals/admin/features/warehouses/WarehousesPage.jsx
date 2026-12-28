import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Package } from "lucide-react";
import { deleteWarehouse, getWarehouses, toggleWarehouseStatus } from "./warehousesApi";
import {
  CreateButton,
  DeleteAction,
  EditAction,
  IconAction,
  ListBar,
  ListError,
  OnOff,
  PageBar,
  PowerAction,
  RowActions,
  TableMessage,
} from "../../../../shared/ui/ListBar";
import { useAdminPath } from "../../../../shared/ui/useAdminPath";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { WarehousePincodes } from "./WarehousePincodes";
import { anyErrorText as errorText } from "../../../../shared/api/errorText";

export default function Warehouses() {
  const navigate = useNavigate();
  const ap = useAdminPath();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [pincodesFor, setPincodesFor] = useState(null);
  const [query, setQuery] = useState({ page: 1, limit: 20, search: "" });
  const change = (values) => setQuery((prev) => ({ ...prev, page: 1, ...values }));

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getWarehouses(query.page, query.limit, query.search);
      const data = res?.data?.data || res?.data || {};
      const list = data.warehouses || data.items || (Array.isArray(data) ? data : []);
      setRows(list);
      setTotal((res?.data?.pagination || data.pagination)?.total ?? list.length);
      setError("");
    } catch (err) {
      setError(errorText(err, "Failed to load warehouses"));
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (id, action, fallback) => {
    setSavingId(id);
    try {
      await action(id);
      await load();
    } catch (err) {
      setError(errorText(err, fallback));
    } finally {
      setSavingId(null);
    }
  };

  const remove = (row) => {
    if (window.confirm(`Delete the warehouse "${row.name}"?`)) run(row._id, deleteWarehouse, "Failed to delete warehouse");
  };

  return (
    <div className="text-stone-900">
      <ListBar title="Warehouses" search={{ value: query.search, placeholder: "Search warehouses", onSearch: (search) => change({ search }), live: true }}>
        <CreateButton onClick={() => navigate(ap("warehouse/create"))} />
      </ListBar>
      <ListError>{error}</ListError>
      <div className={tableScrollShell}>
        <table className="w-full min-w-[860px] text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Name</th>
              <th className={thClass}>Address</th>
              <th className={thClass}>City</th>
              <th className={thClass}>Pincode</th>
              <th className={thClass}>Delhivery pickup</th>
              <th className={`${thClass} w-28`}>Status</th>
              <th className={`${thClass} w-48 text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading || !rows.length ? (
              <TableMessage columns={7} loading={loading}>{query.search ? "No warehouse matches your search." : "No warehouses yet."}</TableMessage>
            ) : (
              rows.map((row) => {
                const { line, city, state, pinCode } = row.address || {};
                const active = row.isActive !== false;
                return (
                  <tr key={row._id}>
                    <td>
                      <p className="font-medium text-stone-900">{row.name}</p>
                      {row.code || row.phone ? <p className="text-[12px] text-stone-500">{[row.code, row.phone].filter(Boolean).join(", ")}</p> : null}
                    </td>
                    <td className="max-w-xs text-stone-600"><span className="line-clamp-2">{line || "—"}</span></td>
                    <td className="text-stone-700">{[city, state].filter(Boolean).join(", ") || "—"}</td>
                    <td className="text-stone-700 tabular-nums">{pinCode || "—"}</td>
                    <td className="text-stone-600">{row.delhiveryPickupLocationName || "—"}</td>
                    <td><OnOff on={active} /></td>
                    <td>
                      <RowActions>
                        <IconAction icon={MapPin} label="Pincodes it serves" onClick={() => setPincodesFor({ id: row._id, name: row.name })} />
                        <IconAction icon={Package} label="Its stock" onClick={() => navigate(ap("stocks"), { state: { warehouseId: row._id } })} />
                        <PowerAction on={active} disabled={savingId === row._id} onClick={() => run(row._id, toggleWarehouseStatus, "Failed to update status")} />
                        <EditAction label="Edit warehouse" onClick={() => navigate(ap(`warehouse/edit/${row._id}`))} />
                        <DeleteAction label="Delete warehouse" disabled={savingId === row._id} onClick={() => remove(row)} />
                      </RowActions>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <PageBar page={query.page} limit={query.limit} total={total} loading={loading} noun="warehouses" onPage={(page) => change({ page })} onLimit={(limit) => change({ limit })} />
      {pincodesFor ? <WarehousePincodes warehouse={pincodesFor} onClose={() => setPincodesFor(null)} /> : null}
    </div>
  );
}
