import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { deleteGiftItem, getGiftItems, updateGiftItem } from "./giftItemsApi";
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
  Thumb,
} from "../../../../shared/ui/ListBar";
import { useAdminPath } from "../../../../shared/ui/useAdminPath";
import { loadAllPages, useFullList } from "../../../../shared/ui/useFullList";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { ACTIVE_OPTIONS as STATUSES } from "../../../../shared/ui/listOptions";

const loadGiftItems = () => loadAllPages(async (page, size) => (await getGiftItems(page, size, ""))?.data?.items);

export default function GiftItems() {
  const navigate = useNavigate();
  const ap = useAdminPath();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [savingId, setSavingId] = useState(null);
  const match = useCallback(
    (item) =>
      (!status || String(Boolean(item.isActive)) === status) &&
      `${item.name || ""} ${item.description || ""}`.toLowerCase().includes(search.toLowerCase()),
    [search, status],
  );
  const { shown, setRows, loading, error, setError, reload, pageBar } = useFullList({ load: loadGiftItems, match });

  const remove = async (item) => {
    if (!window.confirm(`Delete the gift item "${item.name}"?`)) return;
    try {
      await deleteGiftItem(item._id);
      await reload();
    } catch (err) {
      setError(err?.message || "Failed to delete gift item");
    }
  };

  const toggle = async (item) => {
    setSavingId(item._id);
    try {
      await updateGiftItem(item._id, { isActive: !item.isActive });
      setRows((prev) => prev.map((row) => (row._id === item._id ? { ...row, isActive: !item.isActive } : row)));
      setError("");
    } catch (err) {
      setError(err?.message || "Failed to update gift item");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="text-stone-900">
      <ListBar
        title="Gift items"
        search={{ value: search, placeholder: "Search gift items", onSearch: setSearch, live: true }}
        fields={[{ key: "status", label: "Status", type: "select", value: status, options: STATUSES, wide: true }]}
        onApply={(values) => setStatus(values.status)}
      >
        <CreateButton onClick={() => navigate(ap("gift-items/create"))} />
      </ListBar>
      <ListError>{error}</ListError>
      <div className={tableScrollShell}>
        <table className="w-full min-w-[640px] text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={`${thClass} w-16`}>Image</th>
              <th className={thClass}>Name</th>
              <th className={thClass}>Description</th>
              <th className={`${thClass} w-20`}>Order</th>
              <th className={`${thClass} w-32`}>Status</th>
              <th className={`${thClass} w-32 text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading || !shown.length ? (
              <TableMessage columns={6} loading={loading}>{search || status ? "No gift item matches." : "No gift items yet."}</TableMessage>
            ) : (
              shown.map((item) => (
                <tr key={item._id}>
                  <td><Thumb src={item.image} name={item.name} /></td>
                  <td className="font-medium text-stone-900">{item.name}</td>
                  <td className="text-stone-600"><span className="line-clamp-2">{item.description || "—"}</span></td>
                  <td className="text-stone-600 tabular-nums">{item.sortOrder ?? 0}</td>
                  <td>
                    <div className="flex items-center gap-1">
                      <OnOff on={item.isActive} />
                      {item.isVisible === false ? (
                        <span
                          className="rounded-full bg-canvas-muted px-2 py-0.5 text-[12px] font-semibold text-stone-600"
                          title="Not offered in the checkout gift picker; gift coupons can still use it"
                        >
                          Hidden
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td>
                    <RowActions>
                      <PowerAction on={item.isActive} disabled={savingId === item._id} onClick={() => toggle(item)} />
                      <EditAction label="Edit gift item" onClick={() => navigate(ap(`gift-items/edit/${item._id}`))} />
                      <DeleteAction label="Delete gift item" onClick={() => remove(item)} />
                    </RowActions>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <PageBar {...pageBar} noun="gift items" />
    </div>
  );
}
