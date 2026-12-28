import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { deleteFeature, getFeatures } from "./featuresApi";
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

const loadFeatures = () => loadAllPages(async (page, size) => (await getFeatures(page, size))?.data?.features);

export default function Features() {
  const navigate = useNavigate();
  const ap = useAdminPath();
  const [search, setSearch] = useState("");
  const match = useCallback(
    (feature) => `${feature.featureName || ""} ${feature.description || ""}`.toLowerCase().includes(search.toLowerCase()),
    [search],
  );
  const { shown, loading, error, setError, reload, pageBar } = useFullList({ load: loadFeatures, match });

  const remove = async (feature) => {
    if (!window.confirm(`Delete the feature "${feature.featureName}"?`)) return;
    try {
      await deleteFeature(feature._id);
      await reload();
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || "Failed to delete feature");
    }
  };

  return (
    <div className="text-stone-900">
      <ListBar title="Features" search={{ value: search, placeholder: "Search name or description", onSearch: setSearch, live: true }}>
        <CreateButton onClick={() => navigate(ap("features/create"))} />
      </ListBar>
      <ListError>{error}</ListError>
      <div className={tableScrollShell}>
        <table className="w-full text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={`${thClass} w-16`}>Icon</th>
              <th className={thClass}>Name</th>
              <th className={thClass}>Description</th>
              <th className={`${thClass} w-24 text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading || !shown.length ? (
              <TableMessage columns={4} loading={loading}>{search ? "No feature matches your search." : "No features yet."}</TableMessage>
            ) : (
              shown.map((feature) => (
                <tr key={feature._id}>
                  <td><Thumb src={feature.icon?.imageUrl} name={feature.featureName} contain /></td>
                  <td className="font-medium text-stone-900">{feature.featureName}</td>
                  <td className="text-stone-600"><span className="line-clamp-2">{feature.description || "—"}</span></td>
                  <td>
                    <RowActions>
                      <EditAction label="Edit feature" onClick={() => navigate(ap(`features/edit/${feature._id}`))} />
                      <DeleteAction label="Delete feature" onClick={() => remove(feature)} />
                    </RowActions>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <PageBar {...pageBar} noun="features" />
    </div>
  );
}
