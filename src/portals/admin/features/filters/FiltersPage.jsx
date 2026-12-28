import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { deleteFilter, getFilters, toggleFilterStatus } from "./filtersApi";
import {
  CreateButton,
  DeleteAction,
  EditAction,
  ListBar,
  ListError,
  OnOff,
  PageBar,
  PowerAction,
  RowActions,
  TableMessage,
} from "../../../../shared/ui/ListBar";
import { useAdminPath } from "../../../../shared/ui/useAdminPath";
import { loadAllPages, useFullList } from "../../../../shared/ui/useFullList";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { ACTIVE_OPTIONS as STATUSES } from "../../../../shared/ui/listOptions";

const loadFilters = () => loadAllPages(async (page, size) => (await getFilters(page, size, ""))?.data?.filters);

function valuesText(values = []) {
  const names = values.map((v) => (typeof v === "object" ? v?.label || v?.value || v?.name : v)).filter(Boolean);
  if (!names.length) return "—";
  return names.length > 5 ? `${names.slice(0, 5).join(", ")} +${names.length - 5} more` : names.join(", ");
}

export default function ProductFilters() {
  const navigate = useNavigate();
  const ap = useAdminPath();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [savingId, setSavingId] = useState(null);
  const match = useCallback(
    (filter) =>
      (!status || String(Boolean(filter.isActive)) === status) &&
      `${filter.label || ""} ${filter.key || ""} ${filter.description || ""}`.toLowerCase().includes(search.toLowerCase()),
    [search, status],
  );
  const { shown, setRows, loading, error, setError, reload, pageBar } = useFullList({ load: loadFilters, match });

  const remove = async (filter) => {
    if (!window.confirm(`Delete the filter "${filter.label}"?`)) return;
    try {
      await deleteFilter(filter._id);
      await reload();
    } catch (err) {
      setError(err?.message || "Failed to delete filter");
    }
  };

  const toggle = async (filter) => {
    setSavingId(filter._id);
    try {
      await toggleFilterStatus(filter._id);
      setRows((prev) => prev.map((row) => (row._id === filter._id ? { ...row, isActive: !filter.isActive } : row)));
      setError("");
    } catch (err) {
      setError(err?.message || "Failed to update status");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="text-stone-900">
      <ListBar
        title="Product filters"
        search={{ value: search, placeholder: "Search filters", onSearch: setSearch, live: true }}
        fields={[{ key: "status", label: "Status", type: "select", value: status, options: STATUSES, wide: true }]}
        onApply={(values) => setStatus(values.status)}
      >
        <CreateButton onClick={() => navigate(ap("filters/create"))} />
      </ListBar>
      <ListError>{error}</ListError>
      <div className={tableScrollShell}>
        <table className="w-full min-w-[760px] text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Name</th>
              <th className={thClass}>Values</th>
              <th className={thClass}>Description</th>
              <th className={`${thClass} w-28`}>Status</th>
              <th className={`${thClass} w-32 text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading || !shown.length ? (
              <TableMessage columns={5} loading={loading}>{search || status ? "No filter matches." : "No filters yet."}</TableMessage>
            ) : (
              shown.map((filter) => (
                <tr key={filter._id}>
                  <td>
                    <p className="font-medium text-stone-900">{filter.label}</p>
                    <p className="text-[12px] text-stone-500">{filter.key}</p>
                  </td>
                  <td className="max-w-[320px] text-stone-600">{valuesText(filter.values)}</td>
                  <td className="text-stone-600"><span className="line-clamp-2">{filter.description || "—"}</span></td>
                  <td><OnOff on={filter.isActive} /></td>
                  <td>
                    <RowActions>
                      <PowerAction on={filter.isActive} disabled={savingId === filter._id} onClick={() => toggle(filter)} />
                      <EditAction label="Edit filter" onClick={() => navigate(ap(`filters/edit/${filter._id}`))} />
                      <DeleteAction label="Delete filter" onClick={() => remove(filter)} />
                    </RowActions>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <PageBar {...pageBar} noun="filters" />
    </div>
  );
}
