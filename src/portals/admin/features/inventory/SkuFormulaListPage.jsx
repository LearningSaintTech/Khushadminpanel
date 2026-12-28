import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { deleteSkuFormulaConfig, getAllSkuFormulaConfigs, setActiveSkuFormulaConfig } from "./inventoryCodeApi";
import { Crumbs } from "../../../../shared/ui/Crumbs";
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
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";

const errorText = (err, fallback) => (typeof err === "string" ? err : err?.message) || fallback;

export default function SkuFormulaListPage() {
  const navigate = useNavigate();
  const ap = useAdminPath();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState({ page: 1, limit: 20 });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = (await getAllSkuFormulaConfigs(query))?.data ?? {};
      setRows(data.items ?? []);
      setTotal(data.pagination?.total ?? data.items?.length ?? 0);
      setError("");
    } catch (err) {
      setError(errorText(err, "Could not load SKU formulas"));
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const change = async (question, action, done) => {
    if (!window.confirm(question)) return;
    try {
      await action();
      toast.success(done);
      await load();
    } catch (err) {
      toast.error(errorText(err, "Something went wrong. Try again."));
    }
  };

  return (
    <div className="text-stone-900">
      <Crumbs title="SKU formula" onBack={() => navigate(ap("inventory-codes"))} />
      <ListBar title="SKU formulas">
        <CreateButton onClick={() => navigate(ap("inventory-codes/sku-formula/new"))}>New formula</CreateButton>
      </ListBar>
      <p className="text-[13px] text-muted">Only one formula can be active. It is used to make and check every SKU.</p>
      <ListError>{error}</ListError>
      <div className={tableScrollShell}>
        <table className="w-full min-w-[600px] text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Name</th>
              <th className={thClass}>Formula</th>
              <th className={`${thClass} w-28`}>Status</th>
              <th className={`${thClass} w-28 text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading || !rows.length ? (
              <TableMessage columns={4} loading={loading}>No formulas yet.</TableMessage>
            ) : (
              rows.map((row) => (
                <tr key={row._id}>
                  <td className="font-medium text-stone-900">{row.name}</td>
                  <td className="break-all text-stone-600">{row.skuTemplateString || "—"}</td>
                  <td><OnOff on={row.isActive} /></td>
                  <td>
                    <RowActions>
                      {row.isActive ? null : (
                        <PowerAction on={false} onClick={() => change("Make this the only active SKU formula? The others are turned off.", () => setActiveSkuFormulaConfig(row._id), "Formula is active")} />
                      )}
                      <EditAction label="Edit formula" onClick={() => navigate(ap(`inventory-codes/sku-formula/edit/${row._id}`))} />
                      <DeleteAction label="Delete formula" onClick={() => change("Delete this SKU formula permanently?", () => deleteSkuFormulaConfig(row._id), "Formula deleted")} />
                    </RowActions>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <PageBar page={query.page} limit={query.limit} total={total} loading={loading} noun="formulas" onPage={(page) => setQuery((prev) => ({ ...prev, page }))} onLimit={(limit) => setQuery({ page: 1, limit })} />
    </div>
  );
}
