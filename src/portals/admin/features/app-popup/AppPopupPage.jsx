import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { deleteAppPopup, getAppPopups, updateAppPopup } from "./appPopupApi";
import { CreateButton, DeleteAction, EditAction, ListBar, ListError, OnOff, PageBar, PowerAction, RowActions, TableMessage } from "../../../../shared/ui/ListBar";
import { ACTIVE_OPTIONS } from "../../../../shared/ui/listOptions";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { useAdminPath } from "../../../../shared/ui/useAdminPath";

export default function AppPopupPage() {
  const navigate = useNavigate();
  const ap = useAdminPath();
  const [popups, setPopups] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [query, setQuery] = useState({ page: 1, limit: 20, status: "" });
  const change = (values) => setQuery((prev) => ({ ...prev, page: 1, ...values }));

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAppPopups(query.page, query.limit, query.status);
      const list = res?.data?.popups || [];
      setPopups(list);
      setTotal(res?.data?.pagination?.total ?? list.length);
      setError("");
    } catch (err) {
      setError(err?.message || "Failed to load popups");
      setPopups([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (id, action, failed) => {
    setSavingId(id);
    try {
      await action();
      await load();
    } catch (err) {
      setError(err?.message || failed);
    } finally {
      setSavingId(null);
    }
  };
  const toggle = (popup) => run(popup._id, () => updateAppPopup(popup._id, { isActive: !popup.isActive }), "Failed to change the popup");
  const remove = (popup) => {
    if (window.confirm(`Delete the popup "${popup.title}"?`)) run(popup._id, () => deleteAppPopup(popup._id), "Failed to delete the popup");
  };

  return (
    <div className="text-stone-900">
      <ListBar
        title="App popups"
        fields={[{ key: "status", label: "Status", type: "select", value: query.status, options: ACTIVE_OPTIONS, wide: true }]}
        onApply={change}
      >
        <CreateButton onClick={() => navigate(ap("app-popup/create"))} />
      </ListBar>
      <ListError>{error}</ListError>
      <div className={tableScrollShell}>
        <table className="w-full min-w-[680px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Title</th>
              <th className={thClass}>Popup ID</th>
              <th className={thClass}>Description</th>
              <th className={`${thClass} w-28`}>Status</th>
              <th className={`${thClass} w-32 text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className={`divide-y divide-border/60 ${loading ? "opacity-60" : ""}`}>
            {!popups.length ? (
              <TableMessage columns={5} loading={loading}>{query.status ? "No popup matches." : "No popups yet."}</TableMessage>
            ) : (
              popups.map((popup) => (
                <tr key={popup._id}>
                  <td className="max-w-[220px] truncate font-medium text-stone-900">{popup.title}</td>
                  <td className="whitespace-nowrap text-stone-600">{popup.popupId}</td>
                  <td className="max-w-[320px] truncate text-stone-600">{popup.description || "—"}</td>
                  <td><OnOff on={popup.isActive} /></td>
                  <td>
                    <RowActions>
                      <PowerAction on={popup.isActive} disabled={savingId === popup._id} onClick={() => toggle(popup)} />
                      <EditAction label="Edit popup" onClick={() => navigate(ap(`app-popup/edit/${popup._id}`))} />
                      <DeleteAction label="Delete popup" disabled={savingId === popup._id} onClick={() => remove(popup)} />
                    </RowActions>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <PageBar page={query.page} limit={query.limit} total={total} loading={loading} noun="popups" onPage={(page) => change({ page })} onLimit={(limit) => change({ limit })} />
    </div>
  );
}
