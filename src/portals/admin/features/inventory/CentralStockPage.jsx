import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { getItemsWithSkus, updateItem, setAllCentralStockUniform } from "./skuApi";
import { getSingleItem } from "./itemApi";
import { bulkUploadStockFile } from "../warehouses/warehousesApi";
import { BarButton, ListBar, PageBar, TableMessage } from "../../../../shared/ui/ListBar";
import { ListWithPanel } from "../../../../shared/ui/RecordPanel";
import { rowPanelProps } from "../../../../shared/ui/rowPanel";
import { PanelSection, SidePanel } from "../../../../shared/ui/SidePanel";
import { Badge, Button, Field, Input, Modal, Select } from "../../../../shared/ui/ui";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import logger from "../../../../shared/lib/logger.js";
import toast from 'react-hot-toast';
import { Upload } from 'lucide-react';

const stockLog = logger.child('CentralStock');

function normalizeItemId(item) {
  const id = item?.itemId ?? item?._id;
  return id != null ? String(id) : '';
}

function isUpdateItemResponseOk(res) {
  return (
    res?.success === true ||
    (res &&
      typeof res === 'object' &&
      res.success !== false &&
      (res.data != null || res.message))
  );
}

const MIN_THRESHOLD_STORAGE_KEY = 'centralStockMinThreshold';
const DEFAULT_MIN_CENTRAL = 10;
/** Max SKUs per item in one request — API enforces skuLimit ≤ 100 (see item.controller.js getItemsWithSkus). */
const SKU_PAGE_LIMIT = 100;

/** API allows limit 1–100 per request for GET /items/skus */
const ITEMS_PER_PAGE_CHOICES = [5, 10, 25, 50, 100];
const ITEMS_PER_PAGE_STORAGE_KEY = 'centralStockItemsPerPage';
const PAGE_WIDE_EVERY_SKU_KEY = 'centralStockPageWideEverySku';

function readStoredItemsPerPage() {
  try {
    const v = localStorage.getItem(ITEMS_PER_PAGE_STORAGE_KEY);
    if (v === 'all') return 'all';
    const n = parseInt(v, 10);
    if (ITEMS_PER_PAGE_CHOICES.includes(n)) return n;
  } catch {
    /* ignore */
  }
  return 10;
}

function readStoredMinThreshold() {
  try {
    const v = localStorage.getItem(MIN_THRESHOLD_STORAGE_KEY);
    if (v == null || v === '') return DEFAULT_MIN_CENTRAL;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : DEFAULT_MIN_CENTRAL;
  } catch {
    return DEFAULT_MIN_CENTRAL;
  }
}

/** SKUs on this response page with central stock strictly below threshold. */
function getLowStockSkus(item, minThreshold) {
  const skus = item?.skus || [];
  return skus.filter((s) => Number(s?.stock ?? 0) < minThreshold);
}

/** Smallest central `stock` among loaded SKUs (e.g. sizes 2,3,5 → 2). */
function getMinCentralAmongLoadedSkus(item) {
  const skus = item?.skus || [];
  if (!skus.length) return null;
  let m = Infinity;
  for (const s of skus) {
    const n = Number(s?.stock ?? 0);
    if (!Number.isNaN(n)) m = Math.min(m, n);
  }
  return m === Infinity ? null : m;
}

/** All SKU codes from a full item document (variants → sizes). */
function collectSkuListFromItem(item) {
  if (!item?.variants?.length) return [];
  const set = new Set();
  for (const v of item.variants) {
    for (const sz of v.sizes || []) {
      const s = sz?.sku != null ? String(sz.sku).trim() : '';
      if (s) set.add(s);
    }
  }
  return [...set];
}

function readStoredPageWideEverySku() {
  try {
    return localStorage.getItem(PAGE_WIDE_EVERY_SKU_KEY) === '1';
  } catch {
    return false;
  }
}

const skuCount = (n) => `${n} SKU${n === 1 ? '' : 's'}`;

const BULK_KINDS = [
  { id: 'page', label: 'Products in the list now' },
  { id: 'catalog', label: 'Every product in the shop' },
  { id: 'file', label: 'Different numbers, from a file' },
];

const TEMPLATES = [
  { ext: 'csv', label: 'CSV' },
  { ext: 'json', label: 'JSON' },
  { ext: 'xml', label: 'Excel' },
];

const ItemInventory = () => {
  const initialItemsPerPage = readStoredItemsPerPage();
  const [itemsPerPage, setItemsPerPage] = useState(initialItemsPerPage);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: typeof initialItemsPerPage === 'number' ? initialItemsPerPage : 10,
    total: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [expandedItemId, setExpandedItemId] = useState(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkKind, setBulkKind] = useState('page');
  const [minCentralStock, setMinCentralStock] = useState(readStoredMinThreshold);
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);

  const [editingStock, setEditingStock] = useState({});

  const [bulkFile, setBulkFile] = useState(null);
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [bulkLastResult, setBulkLastResult] = useState(null);
  const bulkFileInputRef = useRef(null);

  /** Per-item input: set central stock to same value for all loaded SKUs */
  const [bulkAllStockValue, setBulkAllStockValue] = useState({});
  const [bulkAllApplyingId, setBulkAllApplyingId] = useState(null);

  /** One value applied to every loaded SKU line on the current items page */
  const [pageWideBulkValue, setPageWideBulkValue] = useState("");
  const [pageWideBulkApplying, setPageWideBulkApplying] = useState(false);
  /** When “All results” is on: fetch each product and PATCH every SKU, not only table rows */
  const [pageWideEverySku, setPageWideEverySku] = useState(
    readStoredPageWideEverySku()
  );

  /** Entire-catalog fast path — Skuapi tries several POST paths until one exists */
  const [fastCatalogValue, setFastCatalogValue] = useState("");
  const [fastCatalogApplying, setFastCatalogApplying] = useState(false);
  const [fastCatalogLastResult, setFastCatalogLastResult] = useState(null);

  /** Inventory list load: indeterminate (single request) or page merge progress */
  const [loadProgress, setLoadProgress] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(MIN_THRESHOLD_STORAGE_KEY, String(minCentralStock));
    } catch {
      /* ignore */
    }
  }, [minCentralStock]);

  useEffect(() => {
    try {
      localStorage.setItem(PAGE_WIDE_EVERY_SKU_KEY, pageWideEverySku ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [pageWideEverySku]);

  const fetchItems = useCallback(async () => {
    stockLog.debug("[CentralStock] fetchItems start", {
      page: pagination.page,
      itemsPerPage,
      search: search,
    });
    setLoading(true);
    setLoadProgress(
      itemsPerPage === "all"
        ? { type: "pages", pct: 0, page: 0, totalPages: 0 }
        : "indeterminate"
    );
    try {
      if (itemsPerPage === 'all') {
        const allItems = [];
        let page = 1;
        const chunkLimit = 100;
        let total = 0;
        let totalPages = 1;

        for (;;) {
          const res = await getItemsWithSkus(
            page,
            chunkLimit,
            1,
            SKU_PAGE_LIMIT,
            search
          );
          if (!res?.success || !Array.isArray(res?.data?.items)) {
            toast.error(res?.message || 'Failed to load items');
            setItems([]);
            setPagination((p) => ({ ...p, page: 1, totalPages: 1, total: 0 }));
            return;
          }
          const chunk = res.data.items;
          const pg = res.data.pagination || {};
          total = pg.total ?? total;
          totalPages = Math.max(1, pg.totalPages ?? 1);
          allItems.push(...chunk);
          const pct = Math.min(100, Math.round((page / totalPages) * 100));
          setLoadProgress({
            type: "pages",
            pct,
            page,
            totalPages,
          });
          if (chunk.length === 0 || page >= totalPages) break;
          page += 1;
        }

        setLoadProgress((prev) =>
          prev && typeof prev === "object" && prev.type === "pages"
            ? { ...prev, pct: 100, page: prev.totalPages || prev.page }
            : { type: "pages", pct: 100, page: totalPages, totalPages }
        );

        setItems(allItems);
        setPagination({
          page: 1,
          limit: allItems.length,
          total: total || allItems.length,
          totalPages: 1,
        });
        stockLog.debug("[CentralStock] fetchItems (all pages)", {
          itemCount: allItems.length,
          catalogTotal: total,
        });
      } else {
        const res = await getItemsWithSkus(
          pagination.page,
          itemsPerPage,
          1,
          SKU_PAGE_LIMIT,
          search
        );

        stockLog.debug("API Response:", res);

        if (res?.success && Array.isArray(res?.data?.items)) {
          const pg = res.data.pagination || {};
          stockLog.debug("[CentralStock] fetchItems success", {
            itemCount: res?.data?.items?.length ?? 0,
            pagination: pg,
          });
          setItems(res.data.items);
          setPagination({
            page: pg.page ?? pagination.page,
            limit: itemsPerPage,
            total: pg.total ?? 0,
            totalPages: pg.totalPages ?? 1,
          });
        } else {
          stockLog.warn("[CentralStock] fetchItems unexpected response", {
            success: res?.success,
            message: res?.message,
            hasItemsArray: Array.isArray(res?.data?.items),
          });
          toast.error(res?.message || 'Failed to load items');
          setItems([]);
        }
      }
    } catch (err) {
      stockLog.error('Fetch error:', err);
      const msg =
        (err && typeof err === 'object' && err.message) ||
        (typeof err === 'string' ? err : null);
      toast.error(msg || 'Error loading inventory');
      setItems([]);
    } finally {
      setLoading(false);
      setLoadProgress(null);
    }
  }, [pagination.page, itemsPerPage, search]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > pagination.totalPages) return;
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const visibleItems = useMemo(() => {
    if (!showLowStockOnly) return items;
    return items.filter((item) => getLowStockSkus(item, minCentralStock).length > 0);
  }, [items, showLowStockOnly, minCentralStock]);

  const saveStock = async (itemId, sku) => {
    stockLog.debug("[CentralStock] saveStock submit", {
      itemId,
      sku,
    });
    if (!itemId || !sku?.sku) {
      stockLog.warn("[CentralStock] saveStock invalid item/sku", { itemId, sku });
      toast.error('Invalid item or SKU');
      return;
    }

    const id = String(itemId);
    const skuCode = String(sku?.sku || '').trim();
    if (!skuCode) {
      toast.error('SKU code is missing');
      return;
    }
    const key = `${id}-${skuCode}`;
    const typed = String(editingStock[key] ?? '').trim();
    const newStock = typed === '' ? NaN : Number(typed);
    stockLog.debug("[CentralStock] saveStock parsed stock", {
      key,
      raw: editingStock[key],
      parsed: newStock,
    });

    if (isNaN(newStock) || newStock < 0) {
      stockLog.warn("[CentralStock] saveStock validation failed", {
        key,
        newStock,
      });
      toast.error('Please enter a valid non-negative number');
      return;
    }

    try {
      const payload = {
        skus: [{
          skuId: sku.sku,          // ← IMPORTANT: using sku.sku as identifier
          stock: newStock
        }]
      };
      stockLog.debug("[CentralStock] updateItem request", { itemId, payload });

      const res = await updateItem(itemId, payload);
      stockLog.debug('Update response:', res);

      if (isUpdateItemResponseOk(res)) {
        toast.success('Stock updated');
        setItems((prev) =>
          prev.map((it) => {
            const itId = normalizeItemId(it);
            if (itId !== id) return it;
            return {
              ...it,
              skus: (it.skus || []).map((s) =>
                String(s?.sku || '').trim() === skuCode
                  ? { ...s, stock: newStock }
                  : s,
              ),
            };
          }),
        );
        setEditingStock((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
        fetchItems().catch(() => {});
      } else {
        toast.error(res?.message || 'Update failed');
      }
    } catch (err) {
      stockLog.error('Update error:', err);
      toast.error(
        (err && typeof err === 'object' && err.message) || 'Failed to save stock',
      );
    }
  };

  const applyStockToAllLoadedSkus = async (item) => {
    const itemId = item.itemId || item._id;
    if (!itemId) {
      toast.error("Invalid product");
      return;
    }
    const list = item.skus || [];
    if (!list.length) {
      toast.error("No SKUs loaded for this product — expand after list loads");
      return;
    }
    const raw = bulkAllStockValue[String(itemId)] ?? "";
    const newStock = Number(String(raw).trim());
    if (Number.isNaN(newStock) || newStock < 0 || !Number.isFinite(newStock)) {
      toast.error("Enter a valid non-negative stock number");
      return;
    }
    const idKey = String(itemId);
    const skuTotal = item.skuPagination?.total ?? list.length;
    if (skuTotal > list.length) {
      const ok = window.confirm(
        `This product has ${skuTotal} SKUs but only ${list.length} are loaded (API page limit). ` +
          `Update will apply only to these ${list.length} SKUs. Continue?`
      );
      if (!ok) return;
    } else if (list.length >= 5) {
      const ok = window.confirm(
        `Set central stock to ${newStock} for all ${list.length} loaded SKUs?`
      );
      if (!ok) return;
    }

    setBulkAllApplyingId(idKey);
    try {
      const payload = {
        skus: list
          .map((s) => String(s?.sku || "").trim())
          .filter(Boolean)
          .map((skuId) => ({ skuId, stock: newStock })),
      };
      if (!payload.skus.length) {
        toast.error("No valid SKU codes in the list");
        return;
      }

      const res = await updateItem(itemId, payload);
      // Clear loading as soon as the write returns — do not wait for list refresh
      // (a slow / hanging GET would otherwise keep the button stuck on "Saving…").
      setBulkAllApplyingId(null);

      if (isUpdateItemResponseOk(res)) {
        toast.success(
          `Updated central stock to ${newStock} for ${payload.skus.length} SKU(s)`
        );
        setBulkAllStockValue((prev) => ({ ...prev, [idKey]: "" }));
        fetchItems().catch((e) => {
          stockLog.error("[CentralStock] refresh after bulk SKU update", e);
          toast.error(
            (e && typeof e === "object" && e.message) ||
              "Stock saved but refreshing the list failed — try Search or reload"
          );
        });
      } else {
        toast.error(res?.message || "Bulk update failed");
      }
    } catch (err) {
      stockLog.error("[CentralStock] applyStockToAllLoadedSkus", err);
      toast.error(
        (err && typeof err === "object" && err.message) ||
          "Failed to update all SKUs"
      );
    } finally {
      setBulkAllApplyingId(null);
    }
  };

  const applyCentralStockToEntireCurrentPage = async () => {
    const newStock = Number(String(pageWideBulkValue).trim());
    if (Number.isNaN(newStock) || newStock < 0 || !Number.isFinite(newStock)) {
      toast.error("Enter a valid non-negative stock number");
      return;
    }
    if (!items.length) {
      toast.error("No products on this page");
      return;
    }

    const useFullCatalogSkus =
      itemsPerPage === "all" && pageWideEverySku;

    let totalLines = 0;
    let partialProducts = 0;
    for (const it of items) {
      const loaded = it.skus?.length || 0;
      const catalogTotal = it.skuPagination?.total ?? loaded;
      if (useFullCatalogSkus) {
        totalLines += catalogTotal;
      } else {
        totalLines += loaded;
        if (catalogTotal > loaded) partialProducts += 1;
      }
    }
    if (!useFullCatalogSkus && !totalLines) {
      toast.error("No SKU lines loaded — wait for the list to load");
      return;
    }
    if (useFullCatalogSkus && totalLines === 0) {
      toast.error("No SKU totals in list — reload or turn off “Every SKU”");
      return;
    }

    let msg = useFullCatalogSkus
      ? `Set central stock to ${newStock} for every SKU in each of ${items.length} product(s)?\n\n` +
        `This loads the full product from the server for each row (about ${totalLines} SKU(s) total) and may take a while.`
      : `Set central stock to ${newStock} for ${totalLines} SKU line(s) across ${items.length} product(s) on this page?`;
    if (!useFullCatalogSkus && partialProducts > 0) {
      msg += `\n\n${partialProducts} product(s) have extra SKUs not loaded here (API limit); only loaded lines will change.`;
    }
    if (!window.confirm(msg)) return;

    setPageWideBulkApplying(true);
    let ok = 0;
    let failed = 0;
    let skuLinesTouched = 0;
    try {
      for (const item of items) {
        const itemId = item.itemId || item._id;
        if (!itemId) {
          failed += 1;
          continue;
        }

        let skuIds = [];
        if (useFullCatalogSkus) {
          try {
            const r = await getSingleItem(String(itemId));
            const inner = r?.data ?? {};
            const full = inner.item ?? inner;
            skuIds = collectSkuListFromItem(full);
          } catch (e) {
            stockLog.error("[CentralStock] getSingleItem for page-wide", itemId, e);
            failed += 1;
            continue;
          }
          if (!skuIds.length) {
            failed += 1;
            continue;
          }
        } else {
          const list = item.skus || [];
          skuIds = list
            .map((s) => String(s?.sku || "").trim())
            .filter(Boolean);
          if (!skuIds.length) continue;
        }

        const payload = {
          skus: skuIds.map((skuId) => ({ skuId, stock: newStock })),
        };
        try {
          const res = await updateItem(itemId, payload);
          if (isUpdateItemResponseOk(res)) {
            ok += 1;
            skuLinesTouched += payload.skus.length;
          } else {
            failed += 1;
          }
        } catch {
          failed += 1;
        }
      }
      if (failed === 0) {
        toast.success(
          `Central stock set to ${newStock} for ${ok} product(s) (${skuLinesTouched} SKU line(s))`
        );
      } else {
        toast.error(
          `Partially updated: ${ok} product(s) ok, ${failed} failed — check console or retry`
        );
      }
      setPageWideBulkValue("");
      fetchItems().catch((e) => {
        stockLog.error("[CentralStock] refresh after page-wide stock", e);
        toast.error(
          (e && typeof e === "object" && e.message) ||
            "Saved but list refresh failed — reload the page"
        );
      });
    } finally {
      setPageWideBulkApplying(false);
    }
  };

  const runFastCatalogCentralStock = async () => {
    const n = Number(String(fastCatalogValue).trim());
    if (!Number.isInteger(n) || n < 0 || !Number.isFinite(n)) {
      toast.error("Enter a valid non-negative integer");
      return;
    }
    const msg1 =
      `Set central stock to ${n} for EVERY SKU line in the ENTIRE catalog (all products in the database).\n\n` +
      "This uses the server bulk path (same as the CLI script). Warehouse stock is not changed.\n\n" +
      "Continue?";
    if (!window.confirm(msg1)) return;
    if (
      !window.confirm(
        "Second confirmation: this overwrites catalog central stock for the whole store. Proceed?"
      )
    ) {
      return;
    }

    setFastCatalogApplying(true);
    setFastCatalogLastResult(null);
    try {
      const res = await setAllCentralStockUniform({ stock: n });
      if (res?.success) {
        const d = res.data ?? {};
        setFastCatalogLastResult(d);
        toast.success(
          res.message ||
            `Catalog updated: ${d.updatedItems ?? 0} product(s), ${d.totalSkuLines ?? 0} SKU line(s)`
        );
        setFastCatalogValue("");
        fetchItems().catch((e) => {
          stockLog.error("[CentralStock] refresh after fast catalog stock", e);
          toast.error(
            (e && typeof e === "object" && e.message) ||
              "Saved but list refresh failed — reload the page"
          );
        });
      } else {
        toast.error(res?.message || "Fast catalog update failed");
      }
    } catch (err) {
      stockLog.error("[CentralStock] runFastCatalogCentralStock", err);
      const status = err && typeof err === "object" ? err.status : undefined;
      const msg = String(
        (err && typeof err === "object" && err.message) || err || ""
      );
      if (
        status === 404 ||
        /cannot post|status code 404|<!doctype html>/i.test(msg)
      ) {
        toast.error(
          "The server does not have this update yet. Ask your developer to deploy the latest backend."
        );
      } else {
        toast.error(msg.trim() || "Fast catalog update failed");
      }
    } finally {
      setFastCatalogApplying(false);
    }
  };

  const handleBulkUpload = async () => {
    if (!bulkFile) {
      toast.error('Choose a file (.json, .csv, .xlsx, .xls, or .xml)');
      return;
    }
    setBulkSubmitting(true);
    setBulkLastResult(null);
    try {
      const formData = new FormData();
      formData.append('file', bulkFile);
      const res = await bulkUploadStockFile(formData);
      if (res?.success) {
        const data = res.data ?? {};
        setBulkLastResult(data);
        const errCount = data.errors?.length ?? 0;
        const appliedCount = data.applied?.length ?? 0;
        if (errCount > 0) {
          toast.error(`Bulk finished with ${errCount} error(s); ${appliedCount} applied`);
        } else {
          toast.success(`Bulk stock applied (${appliedCount} operations)`);
        }
        setBulkFile(null);
        if (bulkFileInputRef.current) bulkFileInputRef.current.value = '';
        fetchItems();
      } else {
        toast.error(res?.message || 'Bulk upload failed');
      }
    } catch (err) {
      stockLog.error('[CentralStock] bulk upload', err);
      toast.error(typeof err === 'string' ? err : err?.message || 'Bulk upload failed');
    } finally {
      setBulkSubmitting(false);
    }
  };

  const openItem = expandedItemId ? items.find((item) => normalizeItemId(item) === expandedItemId) : null;

  const renderPanel = () => {
    if (!openItem) return null;
    const itemId = normalizeItemId(openItem);
    const skus = openItem.skus || [];
    const total = openItem.skuPagination?.total ?? skus.length;
    const allValue = bulkAllStockValue[itemId] ?? '';
    return (
      <SidePanel title={openItem.name || 'Unnamed item'} subtitle={openItem.productId || itemId} onClose={() => setExpandedItemId(null)}>
        {skus.length > 1 ? (
          <PanelSection title="Same stock for all sizes">
            <form
              className="flex gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                applyStockToAllLoadedSkus(openItem);
              }}
            >
              <Input
                type="number"
                min={0}
                step={1}
                placeholder="Stock for each SKU"
                aria-label="Stock for each SKU"
                value={allValue}
                onChange={(event) => setBulkAllStockValue((prev) => ({ ...prev, [itemId]: event.target.value }))}
              />
              <Button type="submit" loading={bulkAllApplyingId === itemId} disabled={String(allValue).trim() === ''}>
                Set all
              </Button>
            </form>
          </PanelSection>
        ) : null}
        <PanelSection title="Stock per SKU">
          {total > skus.length ? (
            <p className="text-[12px] text-warning">Showing {skus.length} of {total} SKUs. Use a file to change the others.</p>
          ) : null}
          {!skus.length ? <p className="text-[13px] text-muted">This product has no SKUs.</p> : null}
          <ul className="divide-y divide-line">
            {skus.map((sku) => {
              const code = String(sku.sku || '').trim();
              const key = `${itemId}-${code}`;
              const saved = Number(sku.stock ?? 0);
              const value = editingStock[key] ?? String(saved);
              const changed = String(value) !== String(saved);
              return (
                <li key={code}>
                  <form
                    className="flex items-center gap-2 py-1.5"
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (changed) saveStock(itemId, sku);
                    }}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-medium break-all text-ink">{code || '—'}</span>
                      {saved < minCentralStock ? (
                        <span className="text-[12px] text-danger">Low, {minCentralStock - saved} short</span>
                      ) : null}
                    </span>
                    <span className="w-20 shrink-0">
                      <Input
                        type="number"
                        min={0}
                        step={1}
                        aria-label={`Stock of ${code}`}
                        value={value}
                        onChange={(event) => setEditingStock((prev) => ({ ...prev, [key]: event.target.value }))}
                      />
                    </span>
                    <Button type="submit" size="sm" disabled={!changed}>Save</Button>
                  </form>
                </li>
              );
            })}
          </ul>
        </PanelSection>
      </SidePanel>
    );
  };

  const everySku = itemsPerPage === 'all' && pageWideEverySku;
  const bulkForms = {
    page: (
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          applyCentralStockToEntireCurrentPage();
        }}
      >
        <p className="text-[13px] text-muted">
          Sets the same central stock for the {items.length} products loaded in the list
          {showLowStockOnly ? ', including the ones the low stock filter hides' : ''}. To cover more products, choose more per page first.
        </p>
        {itemsPerPage === 'all' ? (
          <Field label="Which SKUs" htmlFor="bulk-scope" hint="All SKUs is slower. It opens each product first.">
            <Select id="bulk-scope" value={pageWideEverySku ? 'all' : 'loaded'} onChange={(event) => setPageWideEverySku(event.target.value === 'all')}>
              <option value="loaded">Up to {SKU_PAGE_LIMIT} SKUs of each product</option>
              <option value="all">All SKUs of each product</option>
            </Select>
          </Field>
        ) : null}
        <Field label="Stock for each SKU" htmlFor="bulk-page">
          <Input id="bulk-page" type="number" min={0} step={1} value={pageWideBulkValue} onChange={(event) => setPageWideBulkValue(event.target.value)} />
        </Field>
        <Button type="submit" loading={pageWideBulkApplying} disabled={loading || !items.length || String(pageWideBulkValue).trim() === ''}>
          {everySku ? 'Update all their SKUs' : 'Update these products'}
        </Button>
      </form>
    ),
    catalog: (
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          runFastCatalogCentralStock();
        }}
      >
        <p className="rounded-lg border border-warning/40 bg-warning-bg px-3 py-2 text-[13px] text-warning">
          This replaces the central stock of every SKU in the shop. Warehouse stock does not change. It cannot be undone.
        </p>
        <Field label="Stock for each SKU" htmlFor="bulk-catalog">
          <Input id="bulk-catalog" type="number" min={0} step={1} value={fastCatalogValue} onChange={(event) => setFastCatalogValue(event.target.value)} />
        </Field>
        <Button type="submit" variant="danger" loading={fastCatalogApplying} disabled={loading || String(fastCatalogValue).trim() === ''}>
          Update every product
        </Button>
        {fastCatalogLastResult ? (
          <p className="text-[13px] text-ink">
            Done: {fastCatalogLastResult.updatedItems ?? 0} of {fastCatalogLastResult.examined ?? 0} products updated, {skuCount(fastCatalogLastResult.totalSkuLines ?? 0)}.
            {fastCatalogLastResult.skippedNoSizes ? ` ${fastCatalogLastResult.skippedNoSizes} skipped because they have no sizes.` : ''}
          </p>
        ) : null}
      </form>
    ),
    file: (
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          handleBulkUpload();
        }}
      >
        <p className="text-[13px] text-muted">
          One row per SKU, up to 2,000 rows. Fill <b>sku</b> and <b>central_stock</b>. To move stock to a warehouse as well, fill <b>warehouse_id</b> and <b>warehouse_delta</b>.
        </p>
        <p className="flex flex-wrap gap-3 text-[13px]">
          <span className="text-muted">Sample file:</span>
          {TEMPLATES.map(({ ext, label }) => (
            <a key={ext} href={`/templates/bulk-stock-upload.sample.${ext}`} download className="font-medium text-brand-700 hover:underline">{label}</a>
          ))}
        </p>
        <Field label="File" htmlFor="bulk-file">
          <input
            id="bulk-file"
            ref={bulkFileInputRef}
            type="file"
            accept=".json,.csv,.xlsx,.xls,.xml,application/json,text/csv"
            disabled={bulkSubmitting}
            className="w-full text-[13px]"
            onChange={(event) => {
              setBulkFile(event.target.files?.[0] ?? null);
              setBulkLastResult(null);
            }}
          />
        </Field>
        <Button type="submit" loading={bulkSubmitting} disabled={!bulkFile}>Upload and apply</Button>
        {bulkLastResult?.errors?.length ? (
          <div className="max-h-48 overflow-y-auto rounded-lg border border-danger/30 bg-danger-bg px-3 py-2 text-[12px] text-danger">
            <p className="font-semibold">{bulkLastResult.errors.length} rows were not applied</p>
            <ul>
              {bulkLastResult.errors.map((row, i) => (
                <li key={`${row.sku}-${row.rowIndex}-${i}`}>
                  {row.rowIndex != null ? `Row ${row.rowIndex}, ` : ''}{row.sku ? `${row.sku}: ` : ''}{row.message}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </form>
    ),
  };

  return (
    <div className="text-stone-900">
      <ListBar
        title="Central stock"
        search={{
          value: search,
          placeholder: 'Search name, product ID or SKU',
          live: true,
          onSearch: (value) => {
            setSearch(value);
            setPagination((prev) => ({ ...prev, page: 1 }));
          },
        }}
        fields={[
          {
            key: 'show',
            label: 'Show',
            type: 'select',
            value: showLowStockOnly ? 'low' : '',
            chip: 'Low stock on this page',
            options: [{ id: '', label: 'All products' }, { id: 'low', label: 'Low stock on this page' }],
          },
          {
            key: 'min',
            label: 'Low means below',
            type: 'number',
            min: 0,
            value: String(minCentralStock),
            none: String(DEFAULT_MIN_CENTRAL),
            chip: `Low means below ${minCentralStock}`,
          },
        ]}
        onApply={(values) => {
          if (values.show !== undefined) setShowLowStockOnly(values.show === 'low');
          if (values.min !== undefined) {
            const n = Number(values.min);
            setMinCentralStock(values.min !== '' && Number.isFinite(n) && n >= 0 ? n : DEFAULT_MIN_CENTRAL);
          }
        }}
      >
        <BarButton icon={Upload} onClick={() => setBulkOpen(true)}>Bulk update</BarButton>
      </ListBar>
      {loadProgress?.type === 'pages' ? (
        <p role="status" className="text-[12px] text-muted">
          Loading all products{loadProgress.totalPages ? `, part ${loadProgress.page} of ${loadProgress.totalPages}` : ''}…
        </p>
      ) : null}
      <ListWithPanel panel={renderPanel()}>
        <div className={tableScrollShell}>
          <table className={`w-full min-w-[600px] text-[12px] transition-opacity ${loading && items.length ? 'opacity-60' : ''}`}>
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Product</th>
                <th className={thClass}>Product ID</th>
                <th className={thClass}>SKUs</th>
                <th className={thClass}>Lowest stock</th>
                <th className={thClass}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {!visibleItems.length ? (
                <TableMessage columns={5} loading={loading}>
                  {items.length ? `No product on this page has stock below ${minCentralStock}.` : search ? 'No product matches your search.' : 'No products yet.'}
                </TableMessage>
              ) : (
                visibleItems.map((item) => {
                  const itemId = normalizeItemId(item);
                  const low = getLowStockSkus(item, minCentralStock).length;
                  const loaded = item.skus?.length || 0;
                  return (
                    <tr
                      key={itemId}
                      {...rowPanelProps({
                        open: expandedItemId === itemId,
                        onToggle: () => setExpandedItemId((prev) => (prev === itemId ? null : itemId)),
                        label: `Stock of ${item.name || 'item'}`,
                      })}
                    >
                      <td className="font-medium text-stone-900">{item.name || 'Unnamed item'}</td>
                      <td className="text-stone-600">{item.productId || '—'}</td>
                      <td className="text-stone-600 tabular-nums">{item.skuPagination?.total ?? loaded}</td>
                      <td className="font-semibold text-stone-900 tabular-nums">{getMinCentralAmongLoadedSkus(item) ?? '—'}</td>
                      <td>
                        {!loaded ? <Badge tone="neutral">No SKUs</Badge> : low ? <Badge tone="danger">{skuCount(low)} low</Badge> : <Badge tone="success">In stock</Badge>}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </ListWithPanel>
      <PageBar
        page={itemsPerPage === 'all' ? 1 : pagination.page}
        limit={itemsPerPage}
        limits={[...ITEMS_PER_PAGE_CHOICES, 'all']}
        total={itemsPerPage === 'all' ? items.length : pagination.total}
        loading={loading}
        noun="products"
        onPage={handlePageChange}
        onLimit={(value) => {
          setItemsPerPage(value);
          setPagination((prev) => ({ ...prev, page: 1 }));
          try {
            localStorage.setItem(ITEMS_PER_PAGE_STORAGE_KEY, String(value));
          } catch {
            /* ignore */
          }
        }}
      />
      {bulkOpen ? (
        <Modal title="Bulk update central stock" onClose={() => setBulkOpen(false)}>
          <Field label="What to update" htmlFor="bulk-kind" className="mb-3">
            <Select id="bulk-kind" value={bulkKind} onChange={(event) => setBulkKind(event.target.value)}>
              {BULK_KINDS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </Select>
          </Field>
          {bulkForms[bulkKind]}
        </Modal>
      ) : null}
    </div>
  );
};

export default ItemInventory;