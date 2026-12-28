import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { deletePincode, getPincodes } from "./pincodesApi";
import {
  CreateButton,
  DeleteAction,
  EditAction,
  ListBar,
  ListError,
  PageBar,
  RowActions,
  TableMessage,
} from "../../../../shared/ui/ListBar";
import { useAdminPath } from "../../../../shared/ui/useAdminPath";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";

export default function Pincodes() {
  const navigate = useNavigate();
  const ap = useAdminPath();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState({ page: 1, limit: 20, search: "" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getPincodes(query.page, query.limit, query.search);
      const list = res?.data?.data || [];
      setRows(list);
      setTotal(res?.data?.pagination?.total ?? list.length);
      setError("");
    } catch (err) {
      setError(err?.message || "Failed to load pincodes");
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (pinCode) => {
    if (!window.confirm(`Delete pincode ${pinCode}?`)) return;
    try {
      await deletePincode(pinCode);
      if (rows.length === 1 && query.page > 1) setQuery((prev) => ({ ...prev, page: prev.page - 1 }));
      else await load();
    } catch (err) {
      setError(err?.message || "Failed to delete pincode");
    }
  };

  return (
    <div className="text-stone-900">
      <ListBar
        title="Pincodes we deliver to"
        search={{ value: query.search, placeholder: "Search pincode", onSearch: (search) => setQuery((prev) => ({ ...prev, search, page: 1 })), live: true }}
      >
        <CreateButton onClick={() => navigate(ap("pincode/create"))}>Add pincode</CreateButton>
      </ListBar>
      <ListError>{error}</ListError>
      <div className={tableScrollShell}>
        <table className="w-full text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Pincode</th>
              <th className={`${thClass} w-24 text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading || !rows.length ? (
              <TableMessage columns={2} loading={loading}>{query.search ? "No pincode matches your search." : "No pincodes yet."}</TableMessage>
            ) : (
              rows.map((row) => (
                <tr key={row._id}>
                  <td className="font-medium text-stone-900 tabular-nums">{row.pinCode}</td>
                  <td>
                    <RowActions>
                      <EditAction label="Edit pincode" onClick={() => navigate(ap(`pincode/edit/${row.pinCode}`))} />
                      <DeleteAction label="Delete pincode" onClick={() => remove(row.pinCode)} />
                    </RowActions>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <PageBar
        page={query.page}
        limit={query.limit}
        total={total}
        loading={loading}
        noun="pincodes"
        onPage={(page) => setQuery((prev) => ({ ...prev, page }))}
        onLimit={(limit) => setQuery((prev) => ({ ...prev, limit, page: 1 }))}
      />
    </div>
  );
}
