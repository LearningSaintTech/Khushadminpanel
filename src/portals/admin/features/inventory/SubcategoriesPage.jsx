import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  getAllSubcategories,
  getSubcategoriesByCategory,
  toggleSubcategoryActiveStatus,
  toggleSubcategoryNavbarStatus,
} from "../../../../shared/catalog/subcategoryApi";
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
import { extractBackendMessages } from "../../../../shared/api/extractBackendMessages";
import { normalizeCategoryId, resolveSubcategoryIconUrl } from "./subcategoryDisplay";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { useCategoryOptions } from "./useCategoryOptions";

const errorText = (err) => extractBackendMessages(err).join(" ");

export default function Subcategories() {
  const navigate = useNavigate();
  const { state } = useLocation();
  /** Set when the list was opened from one category. */
  const { categoryId } = useParams();
  const ap = useAdminPath();
  const categories = useCategoryOptions();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [query, setQuery] = useState({ page: 1, limit: 20, search: "", category: categoryId || state?.categoryId || "" });
  const change = (values) => setQuery((prev) => ({ ...prev, page: 1, ...values }));

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = query.category
        ? await getSubcategoriesByCategory(query.category, query.page, query.limit, query.search)
        : await getAllSubcategories(query.page, query.limit, query.search);
      const data = res?.data?.data || res?.data || res || {};
      const list = data.subcategories || data.subCategories || (Array.isArray(data) ? data : []);
      setRows(list);
      setTotal(data.pagination?.total ?? data.total ?? list.length);
      setError("");
    } catch (err) {
      setRows([]);
      setTotal(0);
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const create = () => {
    if (!query.category) {
      toast.error("Choose a category in Filters first. The new subcategory goes under it.");
      return;
    }
    navigate(ap(`inventory/subcategories/${query.category}/create`));
  };

  const edit = (row) =>
    navigate(ap(`inventory/subcategories/edit/${row._id}`), {
      state: { categoryId: normalizeCategoryId(row), subcategory: row, returnTo: ap("subcategoriess") },
    });

  const toggle = async (row, call, changes) => {
    setSavingId(row._id);
    try {
      await call(row._id);
      setRows((prev) => prev.map((r) => (r._id === row._id ? { ...r, ...changes } : r)));
      setError("");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSavingId(null);
    }
  };

  const categoryName = (row) => {
    const id = String(normalizeCategoryId(row) || "");
    return categories.find((c) => c.id === id)?.label || "—";
  };

  return (
    <div className="text-stone-900">
      <ListBar
        title="Subcategories"
        search={{ value: query.search, placeholder: "Search subcategories", onSearch: (search) => change({ search }), live: true }}
        fields={[{ key: "category", label: "Category", type: "select", value: query.category, options: [{ id: "", label: "All" }, ...categories], wide: true }]}
        onApply={change}
      >
        <CreateButton onClick={create} />
      </ListBar>
      <ListError>{error}</ListError>
      <div className={tableScrollShell}>
        <table className="w-full min-w-[860px] text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={`${thClass} w-16`}>Image</th>
              <th className={`${thClass} w-16`}>Icon</th>
              <th className={thClass}>Name</th>
              <th className={thClass}>Category</th>
              <th className={thClass}>Description</th>
              <th className={`${thClass} w-20`}>Order</th>
              <th className={`${thClass} w-28`}>Menu</th>
              <th className={`${thClass} w-24`}>Footer</th>
              <th className={`${thClass} w-28`}>Status</th>
              <th className={`${thClass} w-24 text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading || !rows.length ? (
              <TableMessage columns={10} loading={loading}>{query.search || query.category ? "No subcategory matches." : "No subcategories yet."}</TableMessage>
            ) : (
              rows.map((row) => {
                const inMenu = Boolean(row.isNavbar ?? row.showInNavbar);
                const saving = savingId === row._id;
                return (
                  <tr key={row._id}>
                    <td><Thumb src={row.imageUrl} name={row.name} /></td>
                    <td><Thumb src={resolveSubcategoryIconUrl(row)} name={`${row.name} icon`} contain /></td>
                    <td className="font-medium text-stone-900">
                      <button type="button" title="Show its items" className="text-left hover:text-brand-700 hover:underline" onClick={() => navigate(ap(`inventory/items/${row.categoryId?._id || row.categoryId || query.category}/${row._id}`))}>
                        {row.name}
                      </button>
                    </td>
                    <td className="text-stone-600">{categoryName(row)}</td>
                    <td className="max-w-xs text-stone-600"><span className="line-clamp-2" title={row.description}>{row.description || "—"}</span></td>
                    <td className="text-stone-600 tabular-nums">{row.sortOrder ?? 0}</td>
                    <td><ShowHide on={inMenu} where="the menu" disabled={saving} onClick={() => toggle(row, toggleSubcategoryNavbarStatus, { isNavbar: !inMenu })} /></td>
                    <td className="text-stone-600">{row.isFooter ?? row.showInFooter ? "Shown" : "Hidden"}</td>
                    <td><OnOff on={row.isActive} /></td>
                    <td>
                      <RowActions>
                        <PowerAction on={row.isActive} disabled={saving} onClick={() => toggle(row, toggleSubcategoryActiveStatus, { isActive: !row.isActive })} />
                        <EditAction label="Edit subcategory" onClick={() => edit(row)} />
                      </RowActions>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <PageBar page={query.page} limit={query.limit} total={total} loading={loading} noun="subcategories" onPage={(page) => change({ page })} onLimit={(limit) => change({ limit })} />
    </div>
  );
}
