import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Eye, RefreshCw, Send } from "lucide-react";
import { extractBackendMessages } from "../../../shared/api/extractBackendMessages";
import { catalogCategoryLabel, parseCatalogCategoriesResponse } from "../../../shared/catalog/catalogCategoryDisplay";
import { getAllCategories } from "../../../shared/catalog/categoryApi";
import { getSkuIds } from "../../../shared/catalog/itemSkus";
import {
  CreateButton,
  DeleteAction,
  EditAction,
  IconAction,
  ListBar,
  ListError,
  OnOff,
  PageBar,
  RowActions,
  TableMessage,
} from "../../../shared/ui/ListBar";
import { Button, Modal } from "../../../shared/ui/ui";
import { changeDesignerItemStatus, deleteDesignerItem, listDesignerItems, regenerateDesignerSku } from "../designerApi";
import DesignerItemDetails from "./DesignerItemDetails";
import { DesignStatus } from "./DesignStatus";
import { DESIGN_STATUSES, formatProductTypeAndFit } from "./inventoryDisplay";

const COLUMNS = ["Style", "Product", "Price", "Gender", "SKUs", "Pieces", "Status", "In shop", ""];

/** A design can be sent for approval while it is a draft, and again after a rejection. */
const canSubmit = (status) => ["", "draft", "rejected"].includes(String(status || "").toLowerCase());
const rupees = (value) => `₹${Number(value ?? 0).toLocaleString("en-IN")}`;

export default function DesignerInventoryList() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get("status") || "";
  const [filters, setFilters] = useState({ search: "", categoryId: "" });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [result, setResult] = useState({ rows: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState([]);
  const [busyId, setBusyId] = useState("");
  const [categories, setCategories] = useState([]);
  const [opened, setOpened] = useState(null);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    getAllCategories(1, 500).then(
      (res) => setCategories(parseCatalogCategoriesResponse(res)),
      () => setCategories([]),
    );
  }, []);

  const turnRef = useRef(0);
  const load = useCallback(async () => {
    const turn = ++turnRef.current;
    setLoading(true);
    try {
      const res = await listDesignerItems({
        page,
        limit,
        ...(status ? { status } : {}),
        ...(filters.search ? { search: filters.search } : {}),
        ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
      });
      if (turn !== turnRef.current) return;
      if (!res?.success) throw res || { message: "Could not load your designs." };
      setResult({ rows: res.data?.items || [], total: res.data?.pagination?.total ?? 0 });
      setErrors([]);
    } catch (error) {
      if (turn === turnRef.current) setErrors(extractBackendMessages(error));
    } finally {
      if (turn === turnRef.current) setLoading(false);
    }
  }, [page, limit, status, filters]);
  useEffect(() => {
    load();
  }, [load]);

  const run = async (id, action) => {
    setBusyId(id);
    try {
      await action();
      await load();
    } catch (error) {
      setErrors(extractBackendMessages(error));
    } finally {
      setBusyId("");
    }
  };

  const fields = useMemo(
    () => [
      { key: "status", label: "Status", type: "select", value: status, options: [{ id: "", label: "All" }, ...DESIGN_STATUSES.map((s) => ({ id: s.key, label: s.label }))] },
      { key: "categoryId", label: "Category", type: "select", value: filters.categoryId, options: [{ id: "", label: "All" }, ...categories.map((c) => ({ id: c._id, label: catalogCategoryLabel(c) }))] },
    ],
    [status, filters.categoryId, categories],
  );

  if (opened) {
    return <DesignerItemDetails item={opened} categories={categories} onBack={() => setOpened(null)} onEdit={() => navigate(`/designer/inventory/edit/${opened._id}`)} />;
  }

  return (
    <div>
      <ListBar
        title="My designs"
        search={{
          value: filters.search,
          placeholder: "Search style, SKU or employee",
          live: true,
          onSearch: (search) => {
            setFilters((prev) => ({ ...prev, search }));
            setPage(1);
          },
        }}
        fields={fields}
        onApply={({ status: nextStatus, ...rest }) => {
          setFilters((prev) => ({ ...prev, ...rest }));
          if (nextStatus !== undefined) setSearchParams(nextStatus ? { status: nextStatus } : {}, { replace: true });
          setPage(1);
        }}
      >
        <CreateButton onClick={() => navigate("/designer/inventory/create")}>Create design</CreateButton>
      </ListBar>
      <ListError>{errors.join(" ")}</ListError>
      <div className="list-table overflow-auto">
        <table className="w-full min-w-max text-left">
          <thead>
            <tr>
              {COLUMNS.map((label) => <th key={label || "actions"}>{label}</th>)}
            </tr>
          </thead>
          <tbody className={`divide-y divide-line ${loading ? "opacity-60" : ""}`}>
            {result.rows.length ? (
              result.rows.map((row) => {
                const skus = getSkuIds(row);
                const busy = busyId === row._id;
                return (
                  <tr key={row._id} className="cursor-pointer" onClick={() => setOpened(row)}>
                    <td>
                      <div className="font-semibold text-ink">{row.StyleNumber}</div>
                      <div className="text-[12px] text-muted">{[row.styleName, row.employeeId].filter(Boolean).join(", ") || "—"}</div>
                    </td>
                    <td className="max-w-64">{formatProductTypeAndFit(row)}</td>
                    <td className="whitespace-nowrap tabular-nums">
                      {rupees(row.discountPrice)} <span className="text-muted line-through">{rupees(row.mrp)}</span>
                    </td>
                    <td className="capitalize">{row.gender || "—"}</td>
                    <td className="max-w-56 break-all text-[12px]" title={skus.join(", ")}>
                      {skus.slice(0, 2).join(", ") || "—"}
                      {skus.length > 2 ? <span className="text-muted"> +{skus.length - 2}</span> : null}
                    </td>
                    <td className="tabular-nums">{row.totalProductionQty ?? 0}</td>
                    <td><DesignStatus status={row.status} /></td>
                    <td>
                      <OnOff on={row.isListed} yes="Yes" no="No" />
                      {row.catalogUpdateStatus === "pending" && row.catalogItemId ? (
                        <div className="mt-0.5 text-[12px] text-warning">Change waiting for approval</div>
                      ) : null}
                    </td>
                    <td onClick={(event) => event.stopPropagation()}>
                      <RowActions>
                        <IconAction icon={Eye} label="View" onClick={() => setOpened(row)} />
                        <EditAction onClick={() => navigate(`/designer/inventory/edit/${row._id}`)} />
                        <IconAction icon={RefreshCw} label="Make new SKU codes" disabled={busy} onClick={() => run(row._id, () => regenerateDesignerSku(row._id))} />
                        {canSubmit(row.status) ? (
                          <IconAction icon={Send} label="Send for approval" disabled={busy} onClick={() => run(row._id, () => changeDesignerItemStatus(row._id, "submitted"))} />
                        ) : null}
                        <DeleteAction disabled={busy} onClick={() => setDeleting(row)} />
                      </RowActions>
                    </td>
                  </tr>
                );
              })
            ) : (
              <TableMessage columns={COLUMNS.length} loading={loading}>No designs match.</TableMessage>
            )}
          </tbody>
        </table>
      </div>
      <PageBar page={page} limit={limit} total={result.total} noun="designs" onPage={setPage} onLimit={(n) => { setLimit(n); setPage(1); }} loading={loading} />

      {deleting ? (
        <Modal
          title={`Delete ${deleting.StyleNumber}?`}
          description="The design is removed from your list. This cannot be undone."
          size="sm"
          onClose={() => setDeleting(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setDeleting(null)}>Keep it</Button>
              <Button
                variant="danger"
                onClick={() => {
                  setDeleting(null);
                  run(deleting._id, () => deleteDesignerItem(deleting._id));
                }}
              >
                Delete
              </Button>
            </>
          }
        />
      ) : null}
    </div>
  );
}
