import React, { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Columns3, Edit, Eye, Loader2, Upload, Warehouse } from "lucide-react";
import ComingSoonListCell from "./ComingSoonListCell.jsx";
import { designedByMeta, logDesignedByFromItems } from "./designedByMeta.js";
import {
  searchItems,
  getItemsBySubcategory,
  updateItem,
  getSingleItem,
  bulkUploadItems,
} from "../../apis/itemapi";
import {
  getWarehouses,
  getWarehouseStock,
  updateWarehouseStock,
  addWarehouseStockFromItem,
} from "../../apis/Warehouseapi";
import { itemHasSizeChartContent } from "../../../utils/designerSizeChartDisplay.js";
import ItemPricingHistoryModal from "./ItemPricingHistoryModal.jsx";
import { BarButton, CreateButton, EditAction, IconAction, ListBar, ListError, OnOff, PageBar, RowActions, TableMessage, Thumb } from "../../ui/ListBar";
import { Button, Field, Input, Modal, Select } from "../../ui/ui";
import { useAdminPath } from "../../ui/useAdminPath";
import { tableHeadClass, tableScrollShell, thClass } from "../Section/sectionShared";
import { useCategoryOptions, useSubcategoryOptions } from "./useCategoryOptions";
import { ListWithPanel, RecordPanel } from "../../ui/RecordPanel";
import { PanelSection } from "../../ui/SidePanel";
import { rowPanelProps } from "../../ui/rowPanel";

function itemRowKey(item) {
  return String(item?._id || item?.productId || "");
}

function collectSkuListFromItem(item) {
  if (!item?.variants?.length) return [];
  const set = new Set();
  for (const v of item.variants) {
    for (const sz of v.sizes || []) {
      const s = sz?.sku != null ? String(sz.sku).trim() : "";
      if (s) set.add(s);
    }
  }
  return [...set];
}

function isWarehouseFromItemRouteUnavailable(err) {
  const msg = String(err?.message || err || "");
  if (/404|cannot post|not found|status code 404/i.test(msg)) return true;
  if (Number(err?.status) === 404) return true;
  return false;
}

function normalizeWarehouseRows(res) {
  const payload = res?.data ?? {};
  const list = payload.data ?? payload.stock ?? payload.items ?? [];
  return Array.isArray(list) ? list : [];
}

const btnPrimary =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-brand-700 disabled:opacity-50";
const btnOutline =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-1.5 text-[12px] font-medium text-ink-soft transition-colors hover:border-line-strong disabled:opacity-50";
const tdClass = "text-[12px] text-stone-600 align-middle";
const ITEM_LIST_COLUMNS_STORAGE_KEY = "khush_admin_show_items_visible_columns_v2";

const ITEM_LIST_TABLE_COLUMNS = [
  { key: "index", label: "#", defaultVisible: false },
  { key: "image", label: "Picture", defaultVisible: true },
  { key: "name", label: "Name", defaultVisible: true, alwaysVisible: true },
  { key: "productId", label: "Product ID", defaultVisible: true },
  { key: "designedBy", label: "Designed by", defaultVisible: false },
  { key: "description", label: "Description", defaultVisible: false },
  { key: "seo", label: "SEO", defaultVisible: false },
  { key: "sizeChart", label: "Size chart", defaultVisible: false },
  { key: "warehouse", label: "Warehouse", defaultVisible: true },
  { key: "mrp", label: "MRP", defaultVisible: true },
  { key: "discount", label: "Selling price", defaultVisible: true },
  { key: "pricingHistory", label: "Pricing", defaultVisible: false },
  { key: "createdAt", label: "Created At", defaultVisible: false },
  { key: "updatedAt", label: "Updated At", defaultVisible: false },
  { key: "comingSoon", label: "Coming soon", defaultVisible: false },
  { key: "status", label: "Status", defaultVisible: true },
];

function formatItemListDateTime(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    dateStyle: "short",
    timeStyle: "short",
  });
}


function defaultVisibleKeysFor(columns) {
  return columns.filter((c) => c.defaultVisible).map((c) => c.key);
}

function loadVisibleColumnsFromStorage(storageKey, columns) {
  const fallback = defaultVisibleKeysFor(columns);
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return fallback;
    const validKeys = new Set(columns.map((c) => c.key));
    const keys = [...new Set(parsed.filter((k) => validKeys.has(k)))];
    columns.filter((c) => c.alwaysVisible).forEach((c) => {
      if (!keys.includes(c.key)) keys.unshift(c.key);
    });
    return keys.length ? keys : fallback;
  } catch {
    return fallback;
  }
}

function persistVisibleColumns(storageKey, keys) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(keys));
  } catch {
    /* ignore */
  }
}

function ColumnPickerDropdown({
  columns,
  visibleKeys,
  onToggle,
  onReset,
  onSelectAll,
  open,
  onOpenChange,
}) {
  return (
    <div className="relative shrink-0" data-showitems-column-picker>
      <BarButton icon={Columns3} aria-expanded={open} onClick={() => onOpenChange(!open)}>Columns</BarButton>
      {open && (
        <div className="absolute right-0 top-full z-30 mt-1 w-[min(100vw-1.5rem,20rem)] rounded-lg border border-stone-200 bg-white p-2.5 shadow-lg ring-1 ring-black/5">
          <p className="mb-2 text-[12px] font-semibold text-stone-700">Choose columns to show</p>
          <div className="max-h-52 overflow-y-auto space-y-1 pr-0.5">
            {columns.map((col) => {
              const checked = visibleKeys.includes(col.key);
              const locked = !!col.alwaysVisible;
              return (
                <label
                  key={col.key}
                  className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-[12px] ${
                    locked ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-stone-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={locked}
                    onChange={() => onToggle(col.key)}
                    className="rounded border-stone-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span className="text-stone-800">{col.label}</span>
                </label>
              );
            })}
          </div>
          <div className="mt-2 flex gap-3 border-t border-stone-100 pt-2">
            <button
              type="button"
              onClick={onSelectAll}
              className="text-[12px] font-medium text-brand-600 hover:text-brand-800"
            >
              Show all
            </button>
            <button
              type="button"
              onClick={onReset}
              className="text-[12px] font-medium text-stone-600 hover:text-stone-800"
            >
              Reset default
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** A new item needs a category and a subcategory before its form opens. */
function ChoosePlace({ categories, subcategories, start, onClose, onChoose }) {
  const [category, setCategory] = useState(start.category);
  const [subcategory, setSubcategory] = useState(start.subcategory);
  return (
    <Modal
      title="Add item"
      description="Choose where the new item goes."
      size="sm"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button disabled={!category || !subcategory} onClick={() => onChoose(category, subcategory)}>Continue</Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="Category" htmlFor="new-item-category">
          <Select
            id="new-item-category"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setSubcategory("");
            }}
          >
            <option value="">Choose a category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </Select>
        </Field>
        <Field label="Subcategory" htmlFor="new-item-subcategory">
          <Select id="new-item-subcategory" value={subcategory} disabled={!category} onChange={(event) => setSubcategory(event.target.value)}>
            <option value="">Choose a subcategory</option>
            {subcategories.filter((sub) => sub.category === category).map((sub) => <option key={sub.id} value={sub.id}>{sub.label}</option>)}
          </Select>
        </Field>
      </div>
    </Modal>
  );
}

const ShowItems = () => {
  const navigate = useNavigate();
  /** Set when the list was opened from one subcategory. */
  const place = useParams();
  const ap = useAdminPath();
  const categories = useCategoryOptions();
  const subcategories = useSubcategoryOptions();
  const [choosingPlace, setChoosingPlace] = useState(false);

  // State
  const [items, setItems] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState(place.categoryId || "");
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState(place.subcategoryId || "");
  const [appliedSearchTerm, setAppliedSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [limit, setLimit] = useState(10);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [jsonFile, setJsonFile] = useState(null);
  const [imageFiles, setImageFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [editingPriceItemId, setEditingPriceItemId] = useState(null);
  const [editingDiscountItemId, setEditingDiscountItemId] = useState(null);
  const [editingPriceValue, setEditingPriceValue] = useState("");
  const [editingDiscountValue, setEditingDiscountValue] = useState("");
  const [savingPrice, setSavingPrice] = useState(false);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState(() =>
    loadVisibleColumnsFromStorage(ITEM_LIST_COLUMNS_STORAGE_KEY, ITEM_LIST_TABLE_COLUMNS),
  );

  const activeColumns = useMemo(
    () => ITEM_LIST_TABLE_COLUMNS.filter((c) => visibleColumns.includes(c.key)),
    [visibleColumns],
  );

  const tableColSpan = activeColumns.length + 1;

  const toggleColumn = useCallback((key) => {
    const def = ITEM_LIST_TABLE_COLUMNS.find((c) => c.key === key);
    if (def?.alwaysVisible) return;
    setVisibleColumns((prev) => {
      const has = prev.includes(key);
      const without = has ? prev.filter((k) => k !== key) : [...prev, key];
      const always = ITEM_LIST_TABLE_COLUMNS.filter((c) => c.alwaysVisible).map((c) => c.key);
      const next = [...new Set([...always, ...without])];
      if (next.length <= always.length && has) return prev;
      persistVisibleColumns(ITEM_LIST_COLUMNS_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const resetColumns = useCallback(() => {
    const next = defaultVisibleKeysFor(ITEM_LIST_TABLE_COLUMNS);
    setVisibleColumns(next);
    persistVisibleColumns(ITEM_LIST_COLUMNS_STORAGE_KEY, next);
  }, []);

  const selectAllColumns = useCallback(() => {
    const next = ITEM_LIST_TABLE_COLUMNS.map((c) => c.key);
    setVisibleColumns(next);
    persistVisibleColumns(ITEM_LIST_COLUMNS_STORAGE_KEY, next);
  }, []);

  useEffect(() => {
    if (!columnsOpen) return;
    const onDocClick = (e) => {
      if (!e.target.closest?.("[data-showitems-column-picker]")) setColumnsOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [columnsOpen]);

  /** Per-row warehouse summary for current table page */
  const [warehouseColLoading, setWarehouseColLoading] = useState(false);
  const [warehouseSummaries, setWarehouseSummaries] = useState({});
  const warehouseListOptsRef = useRef([]);

  /** Warehouse modal (same flow as item.jsx subcategory list) */
  const [warehouseUiItem, setWarehouseUiItem] = useState(null);
  const [warehouseListOpts, setWarehouseListOpts] = useState([]);
  const [warehouseListLoading, setWarehouseListLoading] = useState(false);
  const [pickWarehouseId, setPickWarehouseId] = useState("");
  const [whQtyPerSku, setWhQtyPerSku] = useState("1");
  const [whApplyLoading, setWhApplyLoading] = useState(false);
  const [whPresence, setWhPresence] = useState([]);
  const [whPresenceLoading, setWhPresenceLoading] = useState(false);

  const [pricingHistoryItem, setPricingHistoryItem] = useState(null);
  /** Item shown beside the list. */
  const [panelId, setPanelId] = useState(null);

  useEffect(() => {
    fetchItems(currentPage);
  }, [selectedCategoryId, selectedSubcategoryId, appliedSearchTerm, currentPage, limit]);

  /** Normalize item list + pagination from various backend shapes (apiConnector returns response body). */
  const parseItemsResponse = (res) => {
    if (res == null) return { items: [], pagination: null };

    const tryPayload = (payload) => {
      if (!payload || typeof payload !== "object") return null;
      const items =
        (Array.isArray(payload.items) && payload.items) ||
        (Array.isArray(payload.results) && payload.results) ||
        (Array.isArray(payload.products) && payload.products) ||
        (Array.isArray(payload.data) ? payload.data : null) ||
        (Array.isArray(payload) ? payload : null);
      const pagination =
        payload.pagination ||
        payload.meta ||
        payload.pageInfo ||
        null;
      if (items) return { items, pagination };
      return null;
    };

    // Direct: { items, pagination }
    let out = tryPayload(res);
    if (out) return out;

    // { data: { items, pagination } }
    if (res.data && typeof res.data === "object") {
      out = tryPayload(res.data);
      if (out) return out;
      // { data: { data: { items } } }
      if (res.data.data && typeof res.data.data === "object") {
        out = tryPayload(res.data.data);
        if (out) return out;
      }
    }

    return { items: [], pagination: null };
  };

  /** Turn axios/HTML error bodies into a short UI message */
  const formatItemsLoadError = (err) => {
    const raw =
      (typeof err === "string" && err) ||
      err?.message ||
      err?.response?.data?.message ||
      "";
    const s = String(raw);
    if (s.includes("<!DOCTYPE") || s.includes("Cannot GET")) {
      return "Could not reach the products API (404 or wrong path). Check that the backend exposes GET /items/search (or /items/get/subcategory/:id) under your API base URL.";
    }
    return s.trim() || "Failed to load items";
  };

  /**
   * List products: many backends do not implement GET /items/getAll (404).
   * Prefer search (works with empty search for “all”) and subcategory route when filtered.
   */
  const fetchItems = async (page = 1) => {
    setLoading(true);
    setError(null);

    const q = (appliedSearchTerm || "").trim();

    const runSearchItems = () => {
      const queryParams = { page, limit };
      // Backend expects `keywords` for text search (searchItems also accepts legacy `search`)
      if (q) queryParams.keywords = q;
      if (selectedCategoryId) queryParams.categoryId = selectedCategoryId;
      if (selectedSubcategoryId)
        queryParams.subcategoryId = selectedSubcategoryId;
      return searchItems(queryParams);
    };

    try {
      let res;

      if (selectedSubcategoryId) {
        try {
          res = await getItemsBySubcategory(
            selectedSubcategoryId,
            page,
            limit,
            q
          );
        } catch (subErr) {
          console.warn(
            "[ShowItems] getItemsBySubcategory failed, falling back to searchItems:",
            subErr
          );
          res = await runSearchItems();
        }
      } else {
        res = await runSearchItems();
      }

      const { items: itemsList, pagination: pag } = parseItemsResponse(res);
      logDesignedByFromItems("ShowItems", itemsList);
      setItems(itemsList);
      setPagination(pag);
    } catch (err) {
      console.error("Failed to load items", err);
      setError(formatItemsLoadError(err));
      setItems([]);
      setPagination(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    warehouseListOptsRef.current = warehouseListOpts;
  }, [warehouseListOpts]);

  const fetchWarehousePresenceForItem = useCallback(async (item, opts) => {
    const itemIdStr = String(item._id || item.productId || "");
    const nameQ = (item.name || "").trim();
    if (!nameQ || !opts?.length) return [];
    const rows = await Promise.all(
      opts.map(async (wh) => {
        try {
          const stockRes = await getWarehouseStock(wh.id, 1, 200, {
            itemSearch: nameQ,
          });
          const list = normalizeWarehouseRows(stockRes);
          const mine = list.filter((r) => {
            if (r.itemId && String(r.itemId) === itemIdStr) return true;
            return String(r.productName || "").trim() === nameQ;
          });
          const totalQty = mine.reduce(
            (s, r) => s + (Number(r.quantity) || 0),
            0,
          );
          return {
            id: wh.id,
            name: wh.name,
            code: wh.code,
            city: wh.city,
            skuLines: mine.length,
            totalQty,
          };
        } catch {
          return {
            id: wh.id,
            name: wh.name,
            code: wh.code,
            city: wh.city,
            skuLines: 0,
            totalQty: 0,
            fetchError: true,
          };
        }
      }),
    );
    return [...rows].sort(
      (a, b) => b.totalQty - a.totalQty || a.name.localeCompare(b.name),
    );
  }, []);

  const updateWarehouseSummaryForItem = useCallback(
    async (item, opts) => {
      const k = itemRowKey(item);
      if (!k || !opts?.length) return;
      const presence = await fetchWarehousePresenceForItem(item, opts);
      const withStock = presence.filter(
        (p) => p.totalQty > 0 || p.skuLines > 0,
      );
      setWarehouseSummaries((prev) => ({
        ...prev,
        [k]: {
          hasAny: withStock.length > 0,
          names: withStock.map((w) => w.name),
          summary:
            withStock.length === 0
              ? "Not in any warehouse"
              : withStock.map((w) => w.name).join(", "),
        },
      }));
    },
    [fetchWarehousePresenceForItem],
  );

  useEffect(() => {
    if (loading || items.length === 0) {
      setWarehouseColLoading(false);
      if (items.length === 0) setWarehouseSummaries({});
      return;
    }
    let cancelled = false;
    (async () => {
      setWarehouseColLoading(true);
      try {
        const res = await getWarehouses(1, 100, "");
        const payload = res?.data ?? {};
        const raw = payload.data ?? payload.warehouses ?? [];
        const opts = (raw || []).map((wh, idx) => {
          const addr = wh.address || {};
          return {
            id: String(wh._id || wh.id || `tmp-${idx}`),
            name: wh.name || "—",
            code: wh.code || "",
            city: addr.city || "",
          };
        });
        const nextMap = {};
        for (const item of items) {
          if (cancelled) return;
          const k = itemRowKey(item);
          if (!k) continue;
          const presence = await fetchWarehousePresenceForItem(item, opts);
          if (cancelled) return;
          const withStock = presence.filter(
            (p) => p.totalQty > 0 || p.skuLines > 0,
          );
          nextMap[k] = {
            hasAny: withStock.length > 0,
            names: withStock.map((w) => w.name),
            summary:
              withStock.length === 0
                ? "Not in any warehouse"
                : withStock.map((w) => w.name).join(", "),
          };
        }
        if (!cancelled) setWarehouseSummaries(nextMap);
      } catch (e) {
        console.error("[ShowItems] warehouse summaries", e);
        if (!cancelled) setWarehouseSummaries({});
      } finally {
        if (!cancelled) setWarehouseColLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [items, loading, fetchWarehousePresenceForItem]);

  const openWarehouseStockModal = useCallback(
    async (item) => {
      setWarehouseUiItem(item);
      setPickWarehouseId("");
      setWhQtyPerSku("1");
      setWarehouseListOpts([]);
      setWhPresence([]);
      setWarehouseListLoading(true);
      setWhPresenceLoading(true);
      try {
        const res = await getWarehouses(1, 100, "");
        const payload = res?.data ?? {};
        const raw = payload.data ?? payload.warehouses ?? [];
        const opts = (raw || []).map((wh, idx) => {
          const addr = wh.address || {};
          return {
            id: String(wh._id || wh.id || `tmp-${idx}`),
            name: wh.name || "—",
            code: wh.code || "",
            city: addr.city || "",
          };
        });
        setWarehouseListOpts(opts);
        setPickWarehouseId(opts[0]?.id || "");

        const presence = await fetchWarehousePresenceForItem(item, opts);
        setWhPresence(presence);
      } catch (e) {
        toast.error(e?.message || "Could not load warehouses");
      } finally {
        setWarehouseListLoading(false);
        setWhPresenceLoading(false);
      }
    },
    [fetchWarehousePresenceForItem],
  );

  const refreshWarehousePresence = useCallback(async () => {
    if (!warehouseUiItem || warehouseListOpts.length === 0) return;
    setWhPresenceLoading(true);
    try {
      const rows = await fetchWarehousePresenceForItem(
        warehouseUiItem,
        warehouseListOpts,
      );
      setWhPresence(rows);
    } catch {
      toast.error("Could not refresh warehouse stock");
    } finally {
      setWhPresenceLoading(false);
    }
  }, [warehouseUiItem, warehouseListOpts, fetchWarehousePresenceForItem]);

  const handleAddAllSkusToWarehouse = useCallback(async () => {
    if (!warehouseUiItem || !pickWarehouseId) {
      toast.error("Choose a warehouse");
      return;
    }
    const q = Number(whQtyPerSku);
    if (!Number.isInteger(q) || q < 1) {
      toast.error("Enter a positive whole number (qty per SKU)");
      return;
    }
    const itemId = String(warehouseUiItem._id || warehouseUiItem.productId);
    setWhApplyLoading(true);
    try {
      let applied = [];
      let failed = [];
      try {
        const res = await addWarehouseStockFromItem(pickWarehouseId, {
          itemId,
          quantity: q,
        });
        const data = res?.data ?? {};
        applied = data.applied ?? [];
        failed = data.failed ?? [];
      } catch (bulkErr) {
        if (!isWarehouseFromItemRouteUnavailable(bulkErr)) throw bulkErr;
        let doc = warehouseUiItem;
        let skus = collectSkuListFromItem(doc);
        if (skus.length === 0) {
          try {
            const r = await getSingleItem(itemId);
            const inner = r?.data ?? {};
            const full = inner.item ?? inner;
            if (full?.variants) doc = full;
            skus = collectSkuListFromItem(doc);
          } catch {
            /* ignore */
          }
        }
        if (skus.length === 0) {
          toast.error("Could not resolve SKUs for this product");
          return;
        }
        for (const sku of skus) {
          try {
            await updateWarehouseStock(pickWarehouseId, { sku, quantity: q });
            applied.push(sku);
          } catch (e) {
            failed.push({
              sku,
              message:
                (e && typeof e === "object" && e.message) ||
                String(e || "Failed"),
            });
          }
        }
      }
      if (failed.length === 0) {
        toast.success(`Moved stock for ${applied.length} SKU(s)`);
      } else {
        toast.error(
          `${applied.length} SKU(s) ok, ${failed.length} failed${
            failed[0]?.message ? `: ${failed[0].message}` : ""
          }`,
        );
      }
      await refreshWarehousePresence();
      await updateWarehouseSummaryForItem(
        warehouseUiItem,
        warehouseListOptsRef.current,
      );
    } catch (err) {
      toast.error(
        typeof err === "string" ? err : err?.message || "Update failed",
      );
    } finally {
      setWhApplyLoading(false);
    }
  }, [
    warehouseUiItem,
    pickWarehouseId,
    whQtyPerSku,
    refreshWarehousePresence,
    updateWarehouseSummaryForItem,
  ]);

  // Navigation handlers
  const openEdit = (item) => {
    const categoryId = item.categoryId || selectedCategoryId;
    const subcategoryId = item.subcategoryId || selectedSubcategoryId;

    if (categoryId && subcategoryId) {
      navigate(
        ap(`inventory/items/${categoryId}/${subcategoryId}/edit/${item._id || item.productId}`),
      );
    } else {
      // Fallback: navigate to item details if category/subcategory not available
      navigate(ap(`inventory/items/${item._id || item.productId}`));
    }
  };

  const openDetails = (item) => {
    navigate(ap(`inventory/items/${item._id || item.productId}`));
  };

  const createIn = (category, subcategory) => navigate(ap(`inventory/items/${category}/${subcategory}/create`));

  const openCreate = () => {
    if (selectedCategoryId && selectedSubcategoryId) createIn(selectedCategoryId, selectedSubcategoryId);
    else setChoosingPlace(true);
  };

  const handleBulkUpload = async () => {
    if (!jsonFile) {
      toast.error("Please select JSON file");
      return;
    }

    if (imageFiles.length === 0) {
      toast.error("Please select product images");
      return;
    }

    try {
      setUploading(true);

      const formData = new FormData();
      formData.append("products", jsonFile);

      imageFiles.forEach((file) => {
        formData.append("images", file);
      });

      const res = await bulkUploadItems(formData);

      toast.success(res?.data?.message || "Bulk upload completed");

      setShowBulkUpload(false);
      setJsonFile(null);
      setImageFiles([]);

      fetchItems(1);
    } catch (err) {
      console.error(err);
      toast.error("Bulk upload failed");
    } finally {
      setUploading(false);
    }
  };

  const startPriceEdit = (item) => {
    setEditingDiscountItemId(null);
    setEditingPriceItemId(item._id || item.productId);
    setEditingPriceValue(String(item.price ?? ""));
  };

  const startDiscountEdit = (item) => {
    setEditingPriceItemId(null);
    setEditingDiscountItemId(item._id || item.productId);
    setEditingDiscountValue(
      item.discountedPrice === null || item.discountedPrice === undefined
        ? ""
        : String(item.discountedPrice),
    );
  };

  const cancelInlineEdit = () => {
    setEditingPriceItemId(null);
    setEditingDiscountItemId(null);
    setEditingPriceValue("");
    setEditingDiscountValue("");
  };

  const saveInlinePrice = async (itemId) => {
    const numericPrice = Number(editingPriceValue);
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      toast.error("Please enter a valid MRP");
      return;
    }
    try {
      setSavingPrice(true);
      const formData = new FormData();
      formData.append("price", String(numericPrice));
      await updateItem(itemId, formData);
      setEditingPriceItemId(null);
      setEditingPriceValue("");
      await fetchItems(currentPage);
    } catch (error) {
      console.error("Failed to update MRP:", error);
      toast.error(error?.message || "Failed to update MRP");
    } finally {
      setSavingPrice(false);
    }
  };

  const saveInlineDiscount = async (itemId) => {
    const hasValue = String(editingDiscountValue).trim() !== "";
    const numericDiscount = Number(editingDiscountValue);
    if (hasValue && (Number.isNaN(numericDiscount) || numericDiscount < 0)) {
      toast.error("Please enter a valid discounted price");
      return;
    }
    try {
      setSavingPrice(true);
      const formData = new FormData();
      formData.append("discountedPrice", hasValue ? String(numericDiscount) : "");
      await updateItem(itemId, formData);
      setEditingDiscountItemId(null);
      setEditingDiscountValue("");
      await fetchItems(currentPage);
    } catch (error) {
      console.error("Failed to update discounted price:", error);
      toast.error(error?.message || "Failed to update discounted price");
    } finally {
      setSavingPrice(false);
    }
  };

  const saveComingSoon = async (itemId, { isComingSoon, launchDate }) => {
    try {
      const formData = new FormData();
      formData.append("isComingSoon", String(Boolean(isComingSoon)));
      formData.append("launchDate", launchDate || "");
      await updateItem(itemId, formData);
      setItems((prev) =>
        prev.map((row) =>
          String(row._id) === String(itemId)
            ? { ...row, isComingSoon: Boolean(isComingSoon), launchDate: launchDate || null }
            : row,
        ),
      );
      toast.success("Coming soon updated");
    } catch (error) {
      console.error("Failed to update coming soon:", error);
      toast.error(error?.message || "Failed to update coming soon");
      throw error;
    }
  };

  const tableMinWidth = Math.max(420, activeColumns.length * 80 + 72);

  const renderItemCell = (key, item, index) => {
    const rowId = item._id || item.productId;
    switch (key) {
      case "index":
        return (
          <td className={`${tdClass} text-stone-400 tabular-nums`}>
            {(currentPage - 1) * limit + index + 1}
          </td>
        );
      case "image":
        return (
          <td className={tdClass}>
            <Thumb src={item?.thumbnail || item?.images?.[0]} name={item.name} />
          </td>
        );
      case "name":
        return (
          <td className={`${tdClass} font-medium text-stone-900 max-w-[260px]`}>
            <span className="line-clamp-2 leading-snug" title={item.name}>
              {item.name || "—"}
            </span>
          </td>
        );
      case "productId":
        return (
          <td className={`${tdClass} max-w-[130px]`}>
            <span className="line-clamp-2 break-all" title={item.productId}>
              {item.productId || "—"}
            </span>
          </td>
        );
      case "designedBy": {
        const designer = designedByMeta(item);
        return (
          <td className={`${tdClass} max-w-[140px]`}>
            {designer.name || designer.id ? (
              <div className="min-w-0">
                <p className="truncate font-medium text-stone-900" title={designer.name}>
                  {designer.name || "Designer"}
                </p>
                <p
                  className="truncate font-mono text-[12px] text-stone-500"
                  title={designer.id}
                >
                  {designer.id || "—"}
                </p>
              </div>
            ) : (
              <span className="text-stone-300">—</span>
            )}
          </td>
        );
      }
      case "description":
        return (
          <td
            className={`${tdClass} max-w-[120px]`}
            title={item.shortDescription || item.description}
          >
            <span className="line-clamp-2 text-stone-500">
              {item.shortDescription || item.description || "—"}
            </span>
          </td>
        );
      case "seo":
        return (
          <td
            className={`${tdClass} max-w-[120px]`}
            title={[
              item.metaTitle && `Title: ${item.metaTitle}`,
              item.metaDescription && `Desc: ${item.metaDescription}`,
              Array.isArray(item.metaTags) &&
                item.metaTags.length &&
                `Tags: ${item.metaTags.join(", ")}`,
            ]
              .filter(Boolean)
              .join("\n")}
          >
            <div className="font-medium text-stone-800 line-clamp-1 text-[12px]">
              {String(item.metaTitle || "").trim() || "—"}
            </div>
            <div className="mt-0.5 text-[12px] text-stone-400 line-clamp-1">
              {Array.isArray(item.metaTags) && item.metaTags.length > 0
                ? item.metaTags.join(", ")
                : ""}
            </div>
          </td>
        );
      case "sizeChart":
        return (
          <td className={`${tdClass} text-center`}>
            {itemHasSizeChartContent(item) ? (
              <OnOff on yes="Yes" />
            ) : (
              <span className="text-stone-300">—</span>
            )}
          </td>
        );
      case "warehouse":
        return (
          <td className={`${tdClass} align-top`}>
            <div className="flex flex-col gap-1 max-w-[160px]">
              {warehouseColLoading ? (
                <span className="inline-flex items-center gap-1 text-[12px] text-stone-500">
                  <Loader2 className="h-3 w-3 animate-spin shrink-0" />
                  …
                </span>
              ) : !(item.name || "").trim() ? (
                <span className="text-[12px] text-amber-700" title="Product name required">
                  No name
                </span>
              ) : (
                <>
                  {warehouseSummaries[itemRowKey(item)]?.hasAny ? (
                    <span
                      className="text-[12px] font-medium text-emerald-700 line-clamp-2 leading-snug"
                      title={warehouseSummaries[itemRowKey(item)]?.summary || ""}
                    >
                      {warehouseSummaries[itemRowKey(item)]?.summary}
                    </span>
                  ) : (
                    <span className="text-[12px] text-stone-400">
                      {warehouseSummaries[itemRowKey(item)]?.summary || "—"}
                    </span>
                  )}
                </>
              )}
            </div>
          </td>
        );
      case "mrp":
        return (
          <td className={`${tdClass} text-right font-medium text-stone-800`}>
            {editingPriceItemId === rowId ? (
              <div className="flex items-center justify-end gap-2">
                <input
                  autoFocus
                  value={editingPriceValue}
                  onChange={(e) => setEditingPriceValue(e.target.value)}
                  className="w-16 rounded border border-stone-200 px-1.5 py-0.5 text-right text-[12px]"
                  placeholder="MRP"
                />
                <button
                  type="button"
                  onClick={() => saveInlinePrice(rowId)}
                  disabled={savingPrice}
                  className="rounded px-1.5 py-0.5 text-[12px] font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-40"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={cancelInlineEdit}
                  disabled={savingPrice}
                  className="rounded px-1.5 py-0.5 text-[12px] text-stone-500 hover:bg-stone-100 disabled:opacity-40"
                >
                  ×
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-end gap-0.5">
                <span className="tabular-nums">₹{item.price || 0}</span>
                <button
                  type="button"
                  onClick={() => startPriceEdit(item)}
                  className="rounded p-0.5 text-stone-400 hover:bg-brand-50 hover:text-brand-600 transition-colors"
                  title="Edit MRP"
                >
                  <Edit className="h-3 w-3" />
                </button>
              </div>
            )}
          </td>
        );
      case "discount":
        return (
          <td className={`${tdClass} text-right`}>
            {editingDiscountItemId === rowId ? (
              <div className="flex items-center justify-end gap-2">
                <input
                  autoFocus
                  value={editingDiscountValue}
                  onChange={(e) => setEditingDiscountValue(e.target.value)}
                  className="w-16 rounded border border-stone-200 px-1.5 py-0.5 text-right text-[12px]"
                  placeholder="Disc."
                />
                <button
                  type="button"
                  onClick={() => saveInlineDiscount(rowId)}
                  disabled={savingPrice}
                  className="rounded px-1.5 py-0.5 text-[12px] font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-40"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={cancelInlineEdit}
                  disabled={savingPrice}
                  className="rounded px-1.5 py-0.5 text-[12px] text-stone-500 hover:bg-stone-100 disabled:opacity-40"
                >
                  ×
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-end gap-0.5">
                {item.discountedPrice ? (
                  <span className="font-medium text-emerald-700 tabular-nums">
                    ₹{item.discountedPrice}
                  </span>
                ) : (
                  <span className="text-stone-300">—</span>
                )}
                <button
                  type="button"
                  onClick={() => startDiscountEdit(item)}
                  className="rounded p-0.5 text-stone-400 hover:bg-brand-50 hover:text-brand-600 transition-colors"
                  title="Edit discount"
                >
                  <Edit className="h-3 w-3" />
                </button>
              </div>
            )}
          </td>
        );
      case "pricingHistory":
        return (
          <td className={`${tdClass} text-center`}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPricingHistoryItem(item);
              }}
              className="inline-flex items-center rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[12px] font-medium text-amber-900 hover:bg-amber-600 hover:text-white hover:border-amber-600 transition-colors whitespace-nowrap"
              title="View pricing history"
            >
              History
            </button>
          </td>
        );
      case "createdAt":
        return (
          <td
            className={`${tdClass} whitespace-nowrap text-stone-500`}
            title={item.createdAt ? new Date(item.createdAt).toISOString() : undefined}
          >
            {formatItemListDateTime(item.createdAt)}
          </td>
        );
      case "updatedAt":
        return (
          <td
            className={`${tdClass} whitespace-nowrap text-stone-500`}
            title={item.updatedAt ? new Date(item.updatedAt).toISOString() : undefined}
          >
            {formatItemListDateTime(item.updatedAt)}
          </td>
        );
      case "comingSoon":
        return (
          <td className={tdClass}>
            <ComingSoonListCell item={item} onSave={saveComingSoon} compact />
          </td>
        );
      case "status":
        return (
          <td className={tdClass}>
            <OnOff on={item.isActive} />
          </td>
        );
      default:
        return <td className={tdClass}>—</td>;
    }
  };

  const thAlign = (key) => {
    if (key === "sizeChart" || key === "pricingHistory") return "text-center";
    if (key === "mrp" || key === "discount") return "text-right";
    return "text-left";
  };

  const panelItem = panelId ? items.find((item) => item._id === panelId) || null : null;
  const renderItemPanel = () => {
    const item = panelItem;
    if (!item) return null;
    const designer = designedByMeta(item);
    const picture = item.thumbnail || item.images?.[0];
    const stock = warehouseSummaries[itemRowKey(item)]?.summary;
    return (
      <RecordPanel
        title={item.name || "Item"}
        subtitle={item.productId}
        onClose={() => setPanelId(null)}
        footer={
          <>
            <button type="button" className={btnPrimary} onClick={() => openEdit(item)}>Edit</button>
            <button type="button" className={btnOutline} onClick={() => openDetails(item)}>Full details</button>
            <button type="button" className={btnOutline} onClick={() => openWarehouseStockModal(item)}>Warehouse stock</button>
            <button type="button" className={btnOutline} onClick={() => setPricingHistoryItem(item)}>Price history</button>
          </>
        }
        sections={[
          {
            title: "Price",
            rows: [
              ["MRP", `₹${item.price || 0}`],
              ["Selling price", item.discountedPrice ? `₹${item.discountedPrice}` : "Not set"],
            ],
          },
          {
            title: "Item",
            rows: [
              ["Status", item.isActive ? "Active" : "Inactive"],
              ["Warehouse", stock],
              ["Size chart", itemHasSizeChartContent(item) ? "Yes" : "No"],
              ["Designed by", designer.name || designer.id],
              ["Created", formatItemListDateTime(item.createdAt)],
              ["Updated", formatItemListDateTime(item.updatedAt)],
            ],
          },
          { title: "Description", text: item.shortDescription || item.description },
          { title: "Search engine title", text: String(item.metaTitle || "").trim() },
        ]}
      >
        {picture ? (
          <img src={picture} alt={item.name || ""} className="mx-auto max-h-44 rounded-lg object-contain" />
        ) : null}
        <PanelSection title="Coming soon">
          <ComingSoonListCell key={item._id} item={item} onSave={saveComingSoon} compact />
        </PanelSection>
      </RecordPanel>
    );
  };

  return (
    <div className="text-stone-900">
        <ListBar
          title="Items"
          search={{
            value: appliedSearchTerm,
            placeholder: "Search name, product ID or SKU",
            live: true,
            onSearch: (value) => {
              setAppliedSearchTerm(value);
              setCurrentPage(1);
            },
          }}
          fields={[
            { key: "category", label: "Category", type: "select", value: selectedCategoryId, options: [{ id: "", label: "All" }, ...categories], clears: "subcategory" },
            {
              key: "subcategory",
              label: "Subcategory",
              type: "select",
              value: selectedSubcategoryId,
              options: (values) => [
                { id: "", label: values.category ? "All" : "Choose a category first" },
                ...subcategories.filter((sub) => sub.category === values.category),
              ],
            },
          ]}
          onApply={(values) => {
            if (values.category !== undefined) setSelectedCategoryId(values.category);
            if (values.subcategory !== undefined) setSelectedSubcategoryId(values.subcategory);
            setCurrentPage(1);
          }}
        >
          <ColumnPickerDropdown
            columns={ITEM_LIST_TABLE_COLUMNS}
            visibleKeys={visibleColumns}
            onToggle={toggleColumn}
            onReset={resetColumns}
            onSelectAll={selectAllColumns}
            open={columnsOpen}
            onOpenChange={setColumnsOpen}
          />
          <BarButton icon={Upload} onClick={() => setShowBulkUpload(true)}>Bulk upload</BarButton>
          <CreateButton onClick={openCreate}>Add item</CreateButton>
        </ListBar>
        <ListError>{error}</ListError>

        {/* Items table */}
        <ListWithPanel panel={renderItemPanel()}>
        <div className={tableScrollShell}>
            <table
              className="w-full text-left text-[12px]"
              style={{ minWidth: `${tableMinWidth}px` }}
            >
              <thead className={tableHeadClass}>
                <tr>
                  {activeColumns.map((col) => (
                    <th
                      key={col.key}
                      className={`${thClass} ${thAlign(col.key)} ${
                        col.key === "index" ? "w-8" : ""
                      } ${col.key === "name" ? "min-w-[120px]" : ""} ${
                        col.key === "description" || col.key === "seo"
                          ? "min-w-[100px]"
                          : ""
                      } ${col.key === "warehouse" ? "min-w-[120px]" : ""}`}
                    >
                      {col.label}
                    </th>
                  ))}
                  <th
                    className={`${thClass} sticky right-0 text-right`}
                  >
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {loading || items.length === 0 ? (
                  <TableMessage columns={tableColSpan} loading={loading}>No item matches.</TableMessage>
                ) : (
                  items.map((item, index) => (
                    <tr
                      key={item._id || item.productId}
                      {...rowPanelProps({
                        open: panelItem?._id === item._id,
                        onToggle: () => setPanelId((id) => (id === item._id ? null : item._id)),
                        label: `Show details of ${item.name || item.productId || "item"}`,
                      })}
                    >
                      {activeColumns.map((col) => (
                        <React.Fragment key={col.key}>
                          {renderItemCell(col.key, item, index)}
                        </React.Fragment>
                      ))}
                      <td
                        className={`${tdClass} sticky right-0 bg-white text-right shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.06)]`}
                      >
                        <RowActions>
                          <IconAction icon={Warehouse} label="Warehouse stock" onClick={() => openWarehouseStockModal(item)} />
                          <IconAction icon={Eye} label="Full details" onClick={() => openDetails(item)} />
                          <EditAction label="Edit item" onClick={() => openEdit(item)} />
                        </RowActions>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
        </div>
        </ListWithPanel>
        <PageBar
          page={currentPage}
          limit={limit}
          total={pagination?.total ?? items.length}
          loading={loading}
          noun="items"
          limits={[10, 20, 50]}
          onPage={setCurrentPage}
          onLimit={(value) => {
            setCurrentPage(1);
            setLimit(value);
          }}
        />

        {choosingPlace ? (
          <ChoosePlace
            categories={categories}
            subcategories={subcategories}
            start={{ category: selectedCategoryId, subcategory: selectedSubcategoryId }}
            onClose={() => setChoosingPlace(false)}
            onChoose={createIn}
          />
        ) : null}

        {warehouseUiItem ? (
          <Modal
            title="Warehouse stock"
            description={[warehouseUiItem.name, warehouseUiItem.productId].filter(Boolean).join(", ")}
            size="lg"
            onClose={() => setWarehouseUiItem(null)}
          >
            <div className="rounded-xl border border-line bg-canvas-muted p-3">
              <h3 className="text-[13px] font-semibold text-ink">Move stock to a warehouse</h3>
              <p className="mb-2 text-[12px] text-muted">
                Takes this quantity from central stock for every SKU of the item.
              </p>
              <div className="flex flex-wrap items-end gap-2">
                <Field label="Warehouse" htmlFor="wh-pick" className="min-w-48 flex-1">
                  <Select
                    id="wh-pick"
                    value={pickWarehouseId}
                    onChange={(e) => setPickWarehouseId(e.target.value)}
                    disabled={warehouseListLoading || whApplyLoading}
                  >
                    {warehouseListOpts.length ? null : <option value="">{warehouseListLoading ? "Loading…" : "No warehouses"}</option>}
                    {warehouseListOpts.map((wh) => (
                      <option key={wh.id} value={wh.id}>{[wh.name, wh.city].filter(Boolean).join(", ")}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Quantity per SKU" htmlFor="wh-qty" className="w-32">
                  <Input id="wh-qty" type="number" min={1} step={1} value={whQtyPerSku} onChange={(e) => setWhQtyPerSku(e.target.value)} disabled={whApplyLoading} />
                </Field>
                <Button
                  loading={whApplyLoading}
                  onClick={handleAddAllSkusToWarehouse}
                  disabled={warehouseListLoading || !pickWarehouseId || !(Number.isInteger(Number(whQtyPerSku)) && Number(whQtyPerSku) >= 1)}
                >
                  Move stock
                </Button>
              </div>
            </div>
            <div className="mt-3 max-h-80 overflow-auto rounded-xl border border-line">
              <table className="w-full text-[13px]">
                <thead className="sticky top-0 bg-canvas-muted text-left text-[12px] text-muted">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Warehouse</th>
                    <th className="px-3 py-2 font-semibold">City</th>
                    <th className="px-3 py-2 text-right font-semibold">SKUs</th>
                    <th className="px-3 py-2 text-right font-semibold">Total stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {whPresenceLoading || !whPresence.length ? (
                    <TableMessage columns={4} loading={whPresenceLoading}>No warehouse stock to show.</TableMessage>
                  ) : (
                    whPresence.map((row) => (
                      <tr key={row.id} className={row.totalQty > 0 ? "font-medium text-ink" : "text-muted"}>
                        <td className="px-3 py-2">{row.name}{row.fetchError ? " (could not load)" : ""}</td>
                        <td className="px-3 py-2">{row.city || "—"}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{row.skuLines}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{row.totalQty}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Modal>
        ) : null}

        {showBulkUpload ? (
          <Modal
            title="Bulk upload items"
            description="Choose the products file and all its pictures."
            onClose={() => setShowBulkUpload(false)}
            footer={
              <>
                <Button variant="secondary" onClick={() => setShowBulkUpload(false)}>Cancel</Button>
                <Button loading={uploading} onClick={handleBulkUpload}>Upload</Button>
              </>
            }
          >
            <div className="space-y-3">
              <Field label="Products file (JSON)" htmlFor="bulk-json">
                <input id="bulk-json" type="file" accept=".json" className="w-full text-[13px]" onChange={(e) => setJsonFile(e.target.files[0])} />
              </Field>
              <Field label="Product pictures" htmlFor="bulk-images">
                <input id="bulk-images" type="file" multiple className="w-full text-[13px]" onChange={(e) => setImageFiles(Array.from(e.target.files))} />
              </Field>
            </div>
          </Modal>
        ) : null}

      <ItemPricingHistoryModal
        open={Boolean(pricingHistoryItem)}
        onClose={() => setPricingHistoryItem(null)}
        itemId={pricingHistoryItem?._id || pricingHistoryItem?.productId}
        itemName={pricingHistoryItem?.name || ""}
        productId={pricingHistoryItem?.productId || ""}
      />
    </div>
  );
};

export default ShowItems;
