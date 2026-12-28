import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { deleteBrand, getBrands } from "./brandsApi";
import {
  CreateButton,
  DeleteAction,
  EditAction,
  ListBar,
  ListError,
  PageBar,
  RowActions,
  TableMessage,
  Thumb,
} from "../../../../shared/ui/ListBar";
import { useAdminPath } from "../../../../shared/ui/useAdminPath";
import { loadAllPages, useFullList } from "../../../../shared/ui/useFullList";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";

const loadBrands = () =>
  loadAllPages(async (page, size) => {
    const res = await getBrands(page, size);
    const data = res?.data?.data || res?.data || {};
    return data.brands || data.items || data;
  });

export default function Brands() {
  const navigate = useNavigate();
  const ap = useAdminPath();
  const [search, setSearch] = useState("");
  const match = useCallback((brand) => (brand.name || "").toLowerCase().includes(search.toLowerCase()), [search]);
  const { shown, loading, error, setError, reload, pageBar } = useFullList({ load: loadBrands, match });

  const remove = async (brand) => {
    if (!window.confirm(`Delete the brand "${brand.name}"?`)) return;
    try {
      await deleteBrand(brand._id);
      await reload();
    } catch (err) {
      setError(err?.message || "Failed to delete brand");
    }
  };

  return (
    <div className="text-stone-900">
      <ListBar title="Brands" search={{ value: search, placeholder: "Search brands", onSearch: setSearch, live: true }}>
        <CreateButton onClick={() => navigate(ap("brands/create"))} />
      </ListBar>
      <ListError>{error}</ListError>
      <div className={tableScrollShell}>
        <table className="w-full text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={`${thClass} w-16`}>Logo</th>
              <th className={thClass}>Name</th>
              <th className={`${thClass} w-24 text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading || !shown.length ? (
              <TableMessage columns={3} loading={loading}>{search ? "No brand matches your search." : "No brands yet."}</TableMessage>
            ) : (
              shown.map((brand) => (
                <tr key={brand._id}>
                  <td><Thumb src={brand.icon?.imageUrl} name={brand.name} contain /></td>
                  <td className="font-medium text-stone-900">{brand.name}</td>
                  <td>
                    <RowActions>
                      <EditAction label="Edit brand" onClick={() => navigate(ap(`brands/edit/${brand._id}`))} />
                      <DeleteAction label="Delete brand" onClick={() => remove(brand)} />
                    </RowActions>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <PageBar {...pageBar} noun="brands" />
    </div>
  );
}
