import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getAllCategories,
  toggleCategoryActiveStatus,
  toggleCategoryNavbarStatus,
  toggleCategoryWebNavbarStatus,
} from "../../../../shared/catalog/categoryApi";
import {
  CreateButton,
  EditAction,
  ListBar,
  ListError,
  OnOff,
  PageBar,
  PowerAction,
  RowActions,
  ShowHide,
  TableMessage,
  Thumb,
} from "../../../../shared/ui/ListBar";
import { useAdminPath } from "../../../../shared/ui/useAdminPath";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { apiErrorText as errorText } from "../../../../shared/api/errorText";

// Not set yet = the website follows the app flag.
const onWebMenu = (row) => (typeof row.isWebNavbar === "boolean" ? row.isWebNavbar : Boolean(row.isNavbar));
export default function Categories() {
  const navigate = useNavigate();
  const ap = useAdminPath();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [query, setQuery] = useState({ page: 1, limit: 20, search: "" });
  const change = (values) => setQuery((prev) => ({ ...prev, page: 1, ...values }));

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAllCategories(query.page, query.limit, query.search);
      const data = res?.data?.data || res?.data || {};
      const list = data.categories || (Array.isArray(data) ? data : []);
      setRows(list);
      setTotal(data.pagination?.total ?? data.total ?? list.length);
      setError("");
    } catch (err) {
      setError(errorText(err, "Failed to load categories"));
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async (row, call, changes) => {
    setSavingId(row._id);
    try {
      await call(row._id);
      setRows((prev) => prev.map((r) => (r._id === row._id ? { ...r, ...changes } : r)));
      setError("");
    } catch (err) {
      setError(errorText(err, "Failed to update category"));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="text-stone-900">
      <ListBar title="Categories" search={{ value: query.search, placeholder: "Search categories", onSearch: (search) => change({ search }), live: true }}>
        <CreateButton onClick={() => navigate(ap("inventory/categories/create"))} />
      </ListBar>
      <ListError>{error}</ListError>
      <div className={tableScrollShell}>
        <table className="w-full min-w-[860px] text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={`${thClass} w-16`}>Image</th>
              <th className={thClass}>Name</th>
              <th className={thClass}>Description</th>
              <th className={`${thClass} w-20`}>Order</th>
              <th className={`${thClass} w-28`}>App menu</th>
              <th className={`${thClass} w-28`}>Website menu</th>
              <th className={`${thClass} w-24`}>Footer</th>
              <th className={`${thClass} w-28`}>Status</th>
              <th className={`${thClass} w-24 text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading || !rows.length ? (
              <TableMessage columns={9} loading={loading}>{query.search ? "No category matches your search." : "No categories yet."}</TableMessage>
            ) : (
              rows.map((row) => {
                const active = row.isActive ?? true;
                const saving = savingId === row._id;
                return (
                  <tr key={row._id}>
                    <td><Thumb src={row.imageUrl} name={row.name} /></td>
                    <td>
                      <button
                        type="button"
                        className="text-left font-medium text-brand-700 hover:underline"
                        title="See its subcategories"
                        onClick={() => navigate(ap(`inventory/subcategories/${row._id}`))}
                      >
                        {row.name}
                      </button>
                    </td>
                    <td className="max-w-xs text-stone-600"><span className="line-clamp-2" title={row.description}>{row.description || "—"}</span></td>
                    <td className="text-stone-600 tabular-nums">{row.sortOrder ?? 0}</td>
                    <td>
                      <ShowHide
                        on={Boolean(row.isNavbar)}
                        where="the app menu"
                        disabled={saving}
                        onClick={() => toggle(row, toggleCategoryNavbarStatus, { isNavbar: !row.isNavbar })}
                      />
                    </td>
                    <td>
                      <ShowHide
                        on={onWebMenu(row)}
                        where="the website menu"
                        disabled={saving}
                        onClick={() => toggle(row, toggleCategoryWebNavbarStatus, { isWebNavbar: !onWebMenu(row) })}
                      />
                    </td>
                    <td className="text-stone-600">{row.isFooter ? "Shown" : "Hidden"}</td>
                    <td><OnOff on={active} /></td>
                    <td>
                      <RowActions>
                        <PowerAction on={active} disabled={saving} onClick={() => toggle(row, toggleCategoryActiveStatus, { isActive: !active })} />
                        <EditAction label="Edit category" onClick={() => navigate(ap(`inventory/categories/edit/${row._id}`))} />
                      </RowActions>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <PageBar page={query.page} limit={query.limit} total={total} loading={loading} noun="categories" onPage={(page) => change({ page })} onLimit={(limit) => change({ limit })} />
    </div>
  );
}
