import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Plus,
  Trash2,
  Loader2,
  ImagePlus,
  Video,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  createDesignerItem,
  designerApi,
  getDesignerListingTemplateById,
  getDesignerSizeChartById,
  getDesignerInventoryCodes,
  getDesignerItemById,
  listDesignerListingTemplates,
  listDesignerSizeCharts,
  updateDesignerItem,
} from "../../apis/designerApi";
import {
  getDesignerInventoryById as adminGetDesignerInventoryById,
  getInventoryCodeOptions as adminGetInventoryCodeOptions,
  listItemListingTemplates as adminListItemListingTemplates,
  listItemSizeCharts as adminListItemSizeCharts,
  updateDesignerInventory as adminUpdateDesignerInventory,
} from "../../../admin/apis/Designerapi";
import { useAdminPanelBasePath } from "../../../context/AdminPanelBasePathContext";
import { getAllCategories } from "../../../admin/apis/categoryapi";
import { getSubcategoriesByCategory } from "../../../admin/apis/subcategoryapis";
import { extractBackendMessages } from "../../../admin/utils/extractBackendMessages";
import {
  SIZE_CHART_PRESETS,
  garmentPresetCategoryLabel,
  inchesToCmText,
  mergeSizeChartsWithPreset,
} from "../../../utils/sizeChartPresets.js";
import { CARE_ICON_OPTIONS } from "../../../utils/designerCareIconOptions.js";
import {
  CARE_ICON_ACCEPT,
  CARE_ICON_UPLOAD_HINT,
  MEASURE_IMAGE_ACCEPT,
  MEASURE_IMAGE_UPLOAD_HINT,
  VARIANT_MEDIA_ACCEPT,
  VARIANT_MEDIA_UPLOAD_HINT,
  partitionFilesByValidator,
  validateCareIconFile,
  validateMeasureImageFile,
  validateVariantMediaFile,
} from "../../../utils/inventoryMediaUploadRules.js";

function isLocalPickedFile(img) {
  if (img == null || typeof img !== "object") return false;
  if (typeof File !== "undefined" && img instanceof File) return true;
  if (typeof Blob !== "undefined" && img instanceof Blob) return true;
  return false;
}

const VIDEO_EXT_RE = /\.(mp4|webm|ogg|mov|m4v)(\?|#|$)/i;

/** Resolve `"image"` | `"video"` from API fields, MIME type, URL, key extension, or picked files. */
function inferVariantMediaType(media) {
  if (media == null) return "image";
  if (isLocalPickedFile(media)) {
    const t = String(media.type || "");
    if (t.startsWith("video/")) return "video";
    if (t.startsWith("image/")) return "image";
    return VIDEO_EXT_RE.test(String(media.name || "")) ? "video" : "image";
  }
  if (typeof media === "string") {
    const s = String(media).trim();
    return s && VIDEO_EXT_RE.test(s) ? "video" : "image";
  }
  if (media && typeof media === "object") {
    const explicit = String(media.type || "").toLowerCase();
    if (explicit === "video" || explicit === "image") return explicit;
    const url = String(media.url || "").trim();
    if (url) return VIDEO_EXT_RE.test(url) ? "video" : "image";
    const key = String(media.imageKey || media.key || "").trim();
    if (key) return VIDEO_EXT_RE.test(key) ? "video" : "image";
  }
  return "image";
}

function isVariantMediaVideo(media) {
  return inferVariantMediaType(media) === "video";
}

function previewKeyForImage(img, idx) {
  if (isLocalPickedFile(img)) {
    return `f-${img.name}-${img.size}-${img.lastModified}-${idx}`;
  }
  if (typeof img === "string") return `s-${idx}-${img.slice(0, 48)}`;
  return `u-${idx}-${img?.url || ""}-${img?.imageKey || ""}`;
}

/** Sort API images once by `order`, then keep array index as display + save order. */
function sortVariantImagesByOrder(images) {
  const raw = Array.isArray(images) ? images : [];
  return [...raw]
    .map((img, idx) => ({ img, idx }))
    .sort((a, b) => {
      const oa = Number(a.img?.order);
      const ob = Number(b.img?.order);
      const hasA = !isLocalPickedFile(a.img) && !Number.isNaN(oa) && oa > 0;
      const hasB = !isLocalPickedFile(b.img) && !Number.isNaN(ob) && ob > 0;
      if (hasA && hasB) return oa - ob || a.idx - b.idx;
      if (hasA && !hasB) return -1;
      if (!hasA && hasB) return 1;
      return a.idx - b.idx;
    })
    .map(({ img }) => img);
}

/** Array order is canonical; sync `order` 1…n on saved media for API. */
function normalizeVariantImagesArray(images) {
  return (Array.isArray(images) ? images : []).map((img, idx) => {
    const order = idx + 1;
    if (isLocalPickedFile(img)) return img;
    if (typeof img === "string") return img;
    return { ...img, order };
  });
}

function variantImageCountLabel(count) {
  return `${count} item${count === 1 ? "" : "s"}`;
}

/** useLayoutEffect so blob previews paint in the same frame as the new file list (useEffect can look “stuck”). */
function VariantMediaPreview({ image }) {
  const [src, setSrc] = useState("");
  const isVideo = isVariantMediaVideo(image);

  useLayoutEffect(() => {
    if (!image) {
      setSrc("");
      return undefined;
    }
    if (isLocalPickedFile(image)) {
      const u = URL.createObjectURL(image);
      setSrc(u);
      return () => URL.revokeObjectURL(u);
    }
    if (typeof image === "string") {
      setSrc(image);
      return undefined;
    }
    setSrc(typeof image?.url === "string" ? image.url : "");
    return undefined;
  }, [image]);

  const frameClass =
    "h-20 w-20 shrink-0 rounded-md border border-amber-100 object-cover";

  if (!src) {
    return (
      <div className="h-20 w-20 shrink-0 rounded-md border border-dashed border-amber-200 bg-white" />
    );
  }
  if (isVideo) {
    return (
      <video
        key={src}
        src={src}
        controls
        muted
        playsInline
        preload="metadata"
        className={frameClass}
      />
    );
  }
  return <img key={src} src={src} alt="" className={frameClass} />;
}

const emptySize = () => ({
  sku: "",
  size: "M",
  plannedQty: 0,
  producedQty: 0,
  barcode: "",
});

const emptyVariant = () => ({
  color: { name: "", hex: "#000000", isMultipleImages: false, totalImages: 0 },
  sizes: [emptySize()],
  images: [],
});

const emptyFabric = () => ({
  name: "",
  gsm: 0,
  width: "",
  lining: "",
  meter: 0,
  costPerMeter: 0,
});

const emptyCosts = () => ({
  trimCost: 0,
  stitchingCost: 0,
  finishingCost: 0,
});

const emptyCareInstruction = () => ({
  iconUrl: "",
  iconKey: "",
  text: "",
  iconFile: null,
});

const emptyCare = () => ({
  description: "",
  instructions: [],
});

/** One unit table (inches or cm) — matches API `sizeCharts.in` / `sizeCharts.cm`. */
const emptyChartSide = () => ({
  headers: [],
  rows: [],
  measureImages: [],
});

const emptySizeCharts = () => ({
  in: emptyChartSide(),
  cm: emptyChartSide(),
});

function mapApiRowsToForm(rows) {
  if (!Array.isArray(rows)) return [];
  return rows.map((r) => {
    const measurements = r?.measurements;
    const asObj =
      measurements instanceof Map
        ? Object.fromEntries(measurements.entries())
        : measurements && typeof measurements === "object"
          ? measurements
          : {};
    return { size: r?.size || "", measurements: asObj };
  });
}

function mapApiMeasureImagesToForm(measureImage) {
  if (!Array.isArray(measureImage)) return [];
  return measureImage
    .map((img) => {
      if (!img) return null;
      if (typeof img === "string") return img;
      if (typeof img === "object") {
        const url = String(img.url || "").trim();
        const imageKey = String(img.imageKey || "").trim();
        if (url || imageKey) return { url, imageKey };
      }
      return null;
    })
    .filter(Boolean);
}

function loadSizeChartsFromDesignerItem(d) {
  const sc = d.sizeCharts;
  if (sc && typeof sc === "object" && (sc.in || sc.cm)) {
    return {
      in: {
        headers: Array.isArray(sc.in?.headers) ? sc.in.headers : [],
        rows: mapApiRowsToForm(sc.in?.rows),
        measureImages: mapApiMeasureImagesToForm(sc.in?.measureImage),
      },
      cm: {
        headers: Array.isArray(sc.cm?.headers) ? sc.cm.headers : [],
        rows: mapApiRowsToForm(sc.cm?.rows),
        measureImages: mapApiMeasureImagesToForm(sc.cm?.measureImage),
      },
    };
  }
  const leg = d.sizeChart;
  const next = emptySizeCharts();
  const u = leg?.unit === "cm" ? "cm" : "in";
  next[u] = {
    headers: Array.isArray(leg?.headers) ? leg.headers : [],
    rows: mapApiRowsToForm(leg?.rows),
    measureImages: mapApiMeasureImagesToForm(leg?.measureImage),
  };
  return next;
}

/** Same as `mapDesignerItemToForm` but clears generated IDs so a new item can be saved. */
function mapImportedDesignerItemToForm(d) {
  const base = mapDesignerItemToForm(d);
  return {
    ...base,
    variants: (base.variants || []).map((v) => ({
      ...v,
      sizes: (v.sizes || []).map((s) => ({
        ...s,
        sku: "",
        barcode: "",
      })),
    })),
  };
}

function normalizeIdList(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value
      .map((v) =>
        typeof v === "object" && v?._id ? String(v._id) : v != null ? String(v) : "",
      )
      .filter(Boolean);
  }
  if (typeof value === "object" && value._id) return [String(value._id)];
  if (typeof value === "string" && value.trim()) return [value.trim()];
  return [];
}

function parseCatalogCategoriesResponse(res) {
  const data = res?.data?.data || res?.data || {};
  const list = data.categories || data;
  return Array.isArray(list) ? list : [];
}

function parseCatalogSubcategoriesResponse(res) {
  const data = res?.data?.data || res?.data || {};
  const list = data.subcategories || data.subCategories || data;
  return Array.isArray(list) ? list : [];
}

const CATALOG_PAGE_SIZE = 15;

function parseCatalogPagination(res, limit) {
  const data = res?.data?.data || res?.data || {};
  const p = data.pagination || res?.pagination || {};
  const total = Number(p.total) || 0;
  const totalPages =
    p.totalPages ||
    p.pages ||
    (total > 0 ? Math.ceil(total / limit) : 1);
  return { totalPages: Math.max(1, Number(totalPages) || 1), total };
}

function CatalogListPager({
  page,
  totalPages,
  onPageChange,
  disabled,
  className = "",
}) {
  const pages = Math.max(1, Number(totalPages) || 1);
  const current = Math.min(Math.max(1, page), pages);
  return (
    <div
      className={`mt-1.5 flex items-center justify-between gap-2 text-[11px] text-gray-600 ${className}`}
    >
      <button
        type="button"
        disabled={disabled || current <= 1}
        onClick={() => onPageChange(current - 1)}
        className="rounded border border-gray-200 bg-white px-2 py-0.5 disabled:opacity-40"
      >
        Prev
      </button>
      <span>
        Page {current} / {pages}
      </span>
      <button
        type="button"
        disabled={disabled || current >= pages}
        onClick={() => onPageChange(current + 1)}
        className="rounded border border-gray-200 bg-white px-2 py-0.5 disabled:opacity-40"
      >
        Next
      </button>
    </div>
  );
}

function catalogCategoryLabel(cat) {
  return String(cat?.name || cat?.title || cat?.categoryName || "Category").trim();
}

function catalogSubcategoryLabel(sub) {
  return String(sub?.name || sub?.title || sub?.subcategoryName || "Subcategory").trim();
}

function mapDesignerItemToForm(d) {
  return {
    StyleNumber: d.StyleNumber || "",
    styleName: d.styleName || "",
    designerName: d.designerName || "",
    employeeId: d.employeeId || "",
    longDescription: d.longDescription || "",
    shortDescription: d.shortDescription || "",
    metaTitle: d.metaTitle || "",
    metaDescription: d.metaDescription || "",
    metaTagsStr: Array.isArray(d.metaTags)
      ? d.metaTags.map((t) => String(t || "").trim()).filter(Boolean).join(", ")
      : "",
    productType: d.productType || "",
    productTypeCode: d.productTypeCode || d.skuCodeInputs?.productTypeCode || "",
    categoryId: d.categoryId ? String(d.categoryId) : "",
    subcategoryId: d.subcategoryId ? String(d.subcategoryId) : "",
    secondaryCategoryId: normalizeIdList(d.secondaryCategoryId),
    secondarySubcategoryId: normalizeIdList(d.secondarySubcategoryId),
    fitType: d.fitType || "",
    gender: d.gender || "men",
    defaultColor: d.defaultColor || "",
    mrp: d.mrp ?? 0,
    discountPrice: d.discountPrice ?? 0,
    fabric: { ...emptyFabric(), ...(d.fabric || {}) },
    costs: { ...emptyCosts(), ...(d.costs || {}) },
    care: {
      ...emptyCare(),
      ...(d.care || {}),
      instructions: Array.isArray(d.care?.instructions)
        ? d.care.instructions.map((inst) => ({
            iconUrl: inst?.iconUrl || "",
            iconKey: inst?.iconKey || "",
            text: inst?.text || "",
            iconFile: null,
          }))
        : [],
    },
    variants:
      Array.isArray(d.variants) && d.variants.length > 0
        ? d.variants.map((v) => ({
            color: {
              name: v.color?.name || "",
              hex: v.color?.hex || "#000000",
              totalImages: v.images?.length ?? v.color?.totalImages ?? 0,
              isMultipleImages: (v.images?.length || 0) > 1,
            },
            sizes: (v.sizes || [emptySize()]).map((s) => ({
              sku: s.sku || "",
              size: s.size || "M",
              plannedQty: s.plannedQty ?? 0,
              producedQty: s.producedQty ?? 0,
              barcode: s.barcode || "",
            })),
            images: Array.isArray(v.images)
              ? normalizeVariantImagesArray(
                  sortVariantImagesByOrder(
                    v.images.map((im, orderIdx) => {
                      if (im == null) return im;
                      if (typeof im === "string") {
                        const url = String(im).trim();
                        if (!url) return im;
                        return {
                          url,
                          imageKey: "",
                          order: orderIdx + 1,
                          type: inferVariantMediaType(im),
                          thumbnail: "",
                        };
                      }
                      if (typeof im !== "object") return im;
                      const url = String(im.url || "").trim();
                      const imageKey = String(im.imageKey ?? im.key ?? "").trim();
                      const orderRaw = im.order;
                      const order =
                        orderRaw != null &&
                        orderRaw !== "" &&
                        !Number.isNaN(Number(orderRaw))
                          ? Number(orderRaw)
                          : orderIdx + 1;
                      const explicit = String(im.type || "").toLowerCase();
                      const type =
                        explicit === "video" || explicit === "image"
                          ? explicit
                          : inferVariantMediaType(im);
                      const thumbnail =
                        im.thumbnail != null ? String(im.thumbnail) : "";
                      return { ...im, url, imageKey, order, type, thumbnail };
                    }),
                  ),
                )
              : [],
          }))
        : [emptyVariant()],
    sizeCharts: loadSizeChartsFromDesignerItem(d),
  };
}

const toNumberOrZero = (value) => {
  if (value === "" || value == null) return 0;
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

/** A measurement value the designer actually typed (blank cells don't count). */
const hasMeasurementValue = (v) =>
  v !== undefined && v !== null && String(v).trim() !== "" && Number.isFinite(Number(v));

/**
 * What one unit (IN or CM) of the size chart has: an image, a complete table, and/or a half-filled row.
 * Blank rows are ignored; a row with some values must have every column filled.
 */
const chartSideSummary = (body) => {
  const headers = Array.isArray(body?.headers) ? body.headers : [];
  const rows = Array.isArray(body?.rows) ? body.rows : [];
  const images = Array.isArray(body?.measureImage) ? body.measureImage : [];
  const hasImage = images.some(
    (img) =>
      img &&
      (String(img.url || "").trim() || String(img.imageKey || "").trim()),
  );
  const keys = headers.map((h) => String(h?.key || "").trim()).filter(Boolean);
  let completeRows = 0;
  let partial = false;
  for (const row of rows) {
    const filled = keys.filter((key) => hasMeasurementValue(row?.measurements?.[key]));
    if (keys.length && filled.length === keys.length) completeRows += 1;
    else if (filled.length > 0) partial = true;
  }
  return { hasImage, hasTable: completeRows > 0, partial };
};

/** Badge text for one unit: what it has, e.g. "image + table", "image", "table", "incomplete row", "empty". */
const sizeChartBadge = (s) => {
  if (s?.partial) return "incomplete row";
  const parts = [s?.hasImage && "image", s?.hasTable && "table"].filter(Boolean);
  return parts.length ? parts.join(" + ") : "empty";
};

/** Size chart rule: a size chart image OR a complete size table (either is enough), and no half-filled rows. */
const chartMeetsRequirement = (body) => {
  const s = chartSideSummary(body);
  return (s.hasImage || s.hasTable) && !s.partial;
};

function normalizeCodeOptionsResponse(res) {
  const root = res?.data ?? res ?? {};
  const payload = root?.data ?? root;
  const list =
    payload?.items ||
    payload?.inventoryCodes ||
    payload?.codes ||
    payload?.data ||
    (Array.isArray(payload) ? payload : []);

  if (!Array.isArray(list)) return [];

  return list
    .filter((row) => row?.isActive !== false)
    .map((row) => ({
      value: String(row?.code || row?.name || "").trim(),
      label: String(row?.name || row?.code || "").trim(),
    }))
    .filter((row) => row.value.length > 0)
    .filter(
      (row, idx, arr) => arr.findIndex((x) => x.value === row.value) === idx,
    );
}

/** Match legacy rows where `productType` stored a code or a display name before `productTypeCode` existed. */
function inferProductTypeCodeFromLegacy(productType, options) {
  const raw = String(productType || "").trim();
  if (!raw || !Array.isArray(options) || options.length === 0) return "";
  const byValue = options.find((o) => o.value === raw);
  if (byValue) return byValue.value;
  const byLabel = options.find((o) => o.label === raw);
  if (byLabel) return byLabel.value;
  return "";
}

function SearchableCodeSelect({
  label,
  required,
  value,
  onChange,
  options,
  loading,
  placeholder,
  allowCustom = false,
  /** Shown on the main button when set; falls back to `value` (e.g. show "Name (CODE)" while `value` stays the code). */
  buttonDisplay,
}) {
  const wrapperRef = useRef(null);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const normalizedSearch = search.trim().toLowerCase();
  const filtered = normalizedSearch
    ? options.filter(
        (opt) =>
          opt.label.toLowerCase().includes(normalizedSearch) ||
          opt.value.toLowerCase().includes(normalizedSearch),
      )
    : options;

  useEffect(() => {
    const onDocClick = (e) => {
      if (!wrapperRef.current?.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  return (
    <div ref={wrapperRef} className="relative">
      <label className="mb-0.5 block text-xs font-medium text-gray-700">
        {label}
      </label>
      <div className="space-y-1">
        <input
          className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
          placeholder={loading ? "Loading options..." : "Search options..."}
          value={search}
          onChange={(e) => {
            const next = e.target.value;
            setSearch(next);
            if (allowCustom) onChange(next);
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          disabled={loading}
        />
        <input type="hidden" value={value || ""} required={required} readOnly />
        <button
          type="button"
          onClick={() => setOpen((s) => !s)}
          className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-left text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:bg-gray-50"
          disabled={loading}
        >
          {buttonDisplay != null && String(buttonDisplay).trim() !== ""
            ? buttonDisplay
            : value || placeholder}
        </button>
        {open && !loading ? (
          <div className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-gray-200 bg-white shadow-lg">
            <button
              type="button"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
              className="w-full border-b border-gray-100 px-2 py-1.5 text-left text-sm text-gray-500 hover:bg-gray-50"
            >
              {placeholder}
            </button>
            {filtered.length === 0 ? (
              <div className="px-2 py-2 text-xs text-gray-500">
                No matching options
              </div>
            ) : (
              filtered.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setSearch("");
                    setOpen(false);
                  }}
                  className="w-full border-b border-gray-100 px-2 py-1.5 text-left text-sm hover:bg-indigo-50"
                >
                  {opt.label} ({opt.value})
                </button>
              ))
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

const DesignerInventoryForm = ({ panel = "designer" } = {}) => {
  const { id } = useParams();
  const isAdminPanel = panel === "admin";
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const adminBasePath = useAdminPanelBasePath();
  const inventoryListPath = isAdminPanel
    ? `${adminBasePath}/designer/inventory`
    : "/designer/inventory";

  const fetchInventoryItem = useCallback(
    (itemId) =>
      isAdminPanel ? adminGetDesignerInventoryById(itemId) : getDesignerItemById(itemId),
    [isAdminPanel]
  );
  const saveInventoryItem = useCallback(
    (itemId, formData) =>
      isAdminPanel
        ? adminUpdateDesignerInventory(itemId, formData)
        : updateDesignerItem(itemId, formData),
    [isAdminPanel]
  );

  const [loading, setLoading] = useState(false);
  const [submitErrors, setSubmitErrors] = useState([]);
  const [uploadValidationErrors, setUploadValidationErrors] = useState([]);
  const [loadItem, setLoadItem] = useState(isEdit);
  /** Admin-only field; shown read-only on edit. */
  const [readOnlyListed, setReadOnlyListed] = useState(null);
  const [loadItemErrors, setLoadItemErrors] = useState([]);
  const [productTypeOptions, setProductTypeOptions] = useState([]);
  const [fitTypeOptions, setFitTypeOptions] = useState([]);
  const [colorCodeOptions, setColorCodeOptions] = useState([]);
  const [catalogCategories, setCatalogCategories] = useState([]);
  const [catalogCategoriesLoading, setCatalogCategoriesLoading] = useState(false);
  const [primarySubcategories, setPrimarySubcategories] = useState([]);
  const [primarySubcategoriesLoading, setPrimarySubcategoriesLoading] = useState(false);
  const [secondarySubcategoriesByCategory, setSecondarySubcategoriesByCategory] =
    useState({});
  /** `'primary'` or a secondary category id — drives subcategory tab panel */
  const [activeSubcategoryTab, setActiveSubcategoryTab] = useState("primary");
  const [categorySearch, setCategorySearch] = useState("");
  const [debouncedCategorySearch, setDebouncedCategorySearch] = useState("");
  const [categoryPage, setCategoryPage] = useState(1);
  const [categoryTotalPages, setCategoryTotalPages] = useState(1);
  const [subcategorySearch, setSubcategorySearch] = useState("");
  const [debouncedSubcategorySearch, setDebouncedSubcategorySearch] = useState("");
  const [subcategoryPage, setSubcategoryPage] = useState(1);
  const [subcategoryTotalPages, setSubcategoryTotalPages] = useState(1);
  const [tabSubcategorySearch, setTabSubcategorySearch] = useState("");
  const [debouncedTabSubcategorySearch, setDebouncedTabSubcategorySearch] =
    useState("");
  const [tabSubcategoryPage, setTabSubcategoryPage] = useState(1);
  const [tabSubcategoryTotalPages, setTabSubcategoryTotalPages] = useState(1);
  const [tabSubcategoriesLoading, setTabSubcategoriesLoading] = useState(false);
  const [sizeChartTemplates, setSizeChartTemplates] = useState([]);
  const [selectedSizeChartTemplateId, setSelectedSizeChartTemplateId] = useState("");
  const [sizeChartTemplateLoading, setSizeChartTemplateLoading] = useState(false);
  const [sizeChartTemplateError, setSizeChartTemplateError] = useState("");
  const [listingTemplates, setListingTemplates] = useState([]);
  const [selectedDescListingTemplateId, setSelectedDescListingTemplateId] = useState("");
  const [selectedCareListingTemplateId, setSelectedCareListingTemplateId] = useState("");
  const [listingTemplateLoading, setListingTemplateLoading] = useState(false);
  const [listingTemplateError, setListingTemplateError] = useState("");
  const [codeLoading, setCodeLoading] = useState(false);
  const [codeLoadError, setCodeLoadError] = useState("");
  const [currentStep, setCurrentStep] = useState(1);
  const [sizeChartCategory, setSizeChartCategory] = useState("upper");
  const [createMode, setCreateMode] = useState("scratch");
  const [importItems, setImportItems] = useState([]);
  const [importLoading, setImportLoading] = useState(false);
  const [selectedImportItemId, setSelectedImportItemId] = useState("");
  const [form, setForm] = useState({
    StyleNumber: "",
    styleName: "",
    designerName: "",
    employeeId: "",
    longDescription: "",
    shortDescription: "",
    metaTitle: "",
    metaDescription: "",
    metaTagsStr: "",
    productType: "",
    productTypeCode: "",
    categoryId: "",
    subcategoryId: "",
    secondaryCategoryId: [],
    secondarySubcategoryId: [],
    fitType: "",
    gender: "men",
    defaultColor: "",
    mrp: 0,
    discountPrice: 0,
    fabric: emptyFabric(),
    costs: emptyCosts(),
    care: emptyCare(),
    variants: [emptyVariant()],
    sizeCharts: emptySizeCharts(),
  });

  useEffect(() => {
    if (isAdminPanel && !isEdit) {
      navigate(inventoryListPath, { replace: true });
    }
  }, [isAdminPanel, isEdit, inventoryListPath, navigate]);

  useEffect(() => {
    if (!isEdit) return;
    (async () => {
      setLoadItem(true);
      setLoadItemErrors([]);
      try {
        const res = await fetchInventoryItem(id);
        if (res?.success && res.data) {
          const d = res.data;
          setReadOnlyListed(Boolean(d.isListed));
          setForm(mapDesignerItemToForm(d));
        } else {
          setLoadItemErrors(
            extractBackendMessages(res || { message: "Could not load item." }),
          );
        }
      } catch (e) {
        setLoadItemErrors(extractBackendMessages(e));
      } finally {
        setLoadItem(false);
      }
    })();
  }, [id, isEdit, fetchInventoryItem]);

  /** Prefill designer-facing fields from auth profile when creating a new item. */
  useEffect(() => {
    if (isEdit || isAdminPanel) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await designerApi.getProfile();
        if (cancelled || !res?.success) return;
        const d = res.data;
        if (!d || typeof d !== "object") return;
        setForm((s) => ({
          ...s,
          designerName: d.name || s.designerName,
          employeeId: d.employeeId || s.employeeId,
        }));
      } catch {
        /* not logged in as designer or profile unavailable */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit]);

  useEffect(() => {
    if (isEdit || createMode !== "import") return;
    (async () => {
      setImportLoading(true);
      try {
        const res = await designerApi.listInventory({
          page: 1,
          limit: 100,
        });
        const payload = res?.data ?? {};
        const items = Array.isArray(payload.items)
          ? payload.items
          : Array.isArray(payload.inventory)
            ? payload.inventory
            : [];
        setImportItems(items);
      } catch (err) {
        setSubmitErrors(extractBackendMessages(err));
      } finally {
        setImportLoading(false);
      }
    })();
  }, [isEdit, createMode]);

  const importSelectedItem = async () => {
    if (!selectedImportItemId) {
      setSubmitErrors(["Select an item to import first."]);
      return;
    }
    setLoading(true);
    setSubmitErrors([]);
    try {
      const res = await getDesignerItemById(selectedImportItemId);
      const d = res?.data;
      if (!d) throw new Error("Could not load selected item.");
      setForm(mapImportedDesignerItemToForm(d));
    } catch (err) {
      setSubmitErrors(extractBackendMessages(err));
    } finally {
      setLoading(false);
    }
  };

  /** When CATEGORY options load (and edit fetch finished), infer missing `productTypeCode` from legacy `productType` and sync display name. */
  useEffect(() => {
    if (productTypeOptions.length === 0 || loadItem) return;
    setForm((s) => {
      let code = String(s.productTypeCode || "").trim();
      if (!code) {
        code = inferProductTypeCodeFromLegacy(
          s.productType,
          productTypeOptions,
        );
      }
      if (!code) return s;
      const opt = productTypeOptions.find((o) => o.value === code);
      const name = opt?.label || s.productType;
      if (s.productTypeCode === code && s.productType === name) return s;
      return { ...s, productTypeCode: code, productType: name };
    });
  }, [productTypeOptions, loadItem]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedCategorySearch(categorySearch.trim()), 350);
    return () => clearTimeout(t);
  }, [categorySearch]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSubcategorySearch(subcategorySearch.trim()), 350);
    return () => clearTimeout(t);
  }, [subcategorySearch]);

  useEffect(() => {
    const t = setTimeout(
      () => setDebouncedTabSubcategorySearch(tabSubcategorySearch.trim()),
      350,
    );
    return () => clearTimeout(t);
  }, [tabSubcategorySearch]);

  useEffect(() => {
    setCategoryPage(1);
  }, [debouncedCategorySearch]);

  useEffect(() => {
    setSubcategoryPage(1);
  }, [debouncedSubcategorySearch, form.categoryId]);

  useEffect(() => {
    setTabSubcategorySearch("");
    setDebouncedTabSubcategorySearch("");
    setSubcategorySearch("");
    setSubcategoryPage(1);
    setTabSubcategoryPage(1);
  }, [activeSubcategoryTab]);

  useEffect(() => {
    setTabSubcategoryPage(1);
  }, [debouncedTabSubcategorySearch]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setCatalogCategoriesLoading(true);
      try {
        const res = await getAllCategories(
          categoryPage,
          CATALOG_PAGE_SIZE,
          debouncedCategorySearch,
        );
        if (!cancelled) {
          setCatalogCategories(parseCatalogCategoriesResponse(res));
          setCategoryTotalPages(parseCatalogPagination(res, CATALOG_PAGE_SIZE).totalPages);
        }
      } catch {
        if (!cancelled) {
          setCatalogCategories([]);
          setCategoryTotalPages(1);
        }
      } finally {
        if (!cancelled) setCatalogCategoriesLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [categoryPage, debouncedCategorySearch]);

  useEffect(() => {
    const categoryId = String(form.categoryId || "").trim();
    if (!categoryId) {
      setPrimarySubcategories([]);
      setSubcategoryTotalPages(1);
      return;
    }
    let cancelled = false;
    (async () => {
      setPrimarySubcategoriesLoading(true);
      try {
        const res = await getSubcategoriesByCategory(
          categoryId,
          subcategoryPage,
          CATALOG_PAGE_SIZE,
          debouncedSubcategorySearch,
        );
        if (!cancelled) {
          setPrimarySubcategories(parseCatalogSubcategoriesResponse(res));
          setSubcategoryTotalPages(parseCatalogPagination(res, CATALOG_PAGE_SIZE).totalPages);
        }
      } catch {
        if (!cancelled) {
          setPrimarySubcategories([]);
          setSubcategoryTotalPages(1);
        }
      } finally {
        if (!cancelled) setPrimarySubcategoriesLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [form.categoryId, subcategoryPage, debouncedSubcategorySearch]);

  const activeSecondaryCategoryId = useMemo(() => {
    if (activeSubcategoryTab === "primary") return "";
    const isSecondary = (form.secondaryCategoryId || []).some(
      (id) => String(id) === String(activeSubcategoryTab),
    );
    return isSecondary ? String(activeSubcategoryTab) : "";
  }, [activeSubcategoryTab, form.secondaryCategoryId]);

  useEffect(() => {
    const categoryId = activeSecondaryCategoryId;
    if (!categoryId) return undefined;
    let cancelled = false;
    (async () => {
      setTabSubcategoriesLoading(true);
      try {
        const res = await getSubcategoriesByCategory(
          categoryId,
          tabSubcategoryPage,
          CATALOG_PAGE_SIZE,
          debouncedTabSubcategorySearch,
        );
        if (cancelled) return;
        const list = parseCatalogSubcategoriesResponse(res);
        setSecondarySubcategoriesByCategory((prev) => ({
          ...prev,
          [categoryId]: list,
        }));
        setTabSubcategoryTotalPages(
          parseCatalogPagination(res, CATALOG_PAGE_SIZE).totalPages,
        );
      } catch {
        if (!cancelled) {
          setSecondarySubcategoriesByCategory((prev) => ({
            ...prev,
            [categoryId]: [],
          }));
          setTabSubcategoryTotalPages(1);
        }
      } finally {
        if (!cancelled) setTabSubcategoriesLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    activeSecondaryCategoryId,
    tabSubcategoryPage,
    debouncedTabSubcategorySearch,
  ]);

  useEffect(() => {
    (async () => {
      setCodeLoading(true);
      setCodeLoadError("");
      try {
        const getCodes = (type) =>
          isAdminPanel
            ? adminGetInventoryCodeOptions(type)
            : getDesignerInventoryCodes({ type, limit: 200 });
        const [categoryRes, fitRes, colorRes] = await Promise.all([
          getCodes("CATEGORY"),
          getCodes("FIT"),
          getCodes("COLOR"),
        ]);

        const categoryOptions = normalizeCodeOptionsResponse(categoryRes);
        const fitOptions = normalizeCodeOptionsResponse(fitRes);
        const colorOptions = normalizeCodeOptionsResponse(colorRes);

        setProductTypeOptions(categoryOptions);
        setFitTypeOptions(fitOptions);
        setColorCodeOptions(colorOptions);
      } catch (err) {
        console.error(
          "[DesignerInventoryForm] Failed to load code options:",
          err,
        );
        setCodeLoadError(
          extractBackendMessages(err)?.[0] ||
            "Could not load product/fit/color codes.",
        );
      } finally {
        setCodeLoading(false);
      }
    })();
  }, [isAdminPanel]);

  useEffect(() => {
    (async () => {
      setSizeChartTemplateLoading(true);
      setSizeChartTemplateError("");
      try {
        const res = isAdminPanel
          ? await adminListItemSizeCharts(id)
          : await listDesignerSizeCharts({ page: 1, limit: 100, isActive: true });
        if (res?.success) {
          setSizeChartTemplates(res?.data?.items || []);
        } else {
          setSizeChartTemplateError("Could not load size chart templates.");
        }
      } catch {
        setSizeChartTemplateError("Could not load size chart templates.");
      } finally {
        setSizeChartTemplateLoading(false);
      }
    })();
  }, [id, isAdminPanel]);

  useEffect(() => {
    (async () => {
      setListingTemplateLoading(true);
      setListingTemplateError("");
      try {
        const res = isAdminPanel
          ? await adminListItemListingTemplates(id)
          : await listDesignerListingTemplates({ page: 1, limit: 100, isActive: true });
        if (res?.success) {
          setListingTemplates(res?.data?.items || []);
        } else {
          setListingTemplateError("Could not load listing templates.");
        }
      } catch {
        setListingTemplateError("Could not load listing templates.");
      } finally {
        setListingTemplateLoading(false);
      }
    })();
  }, [id, isAdminPanel]);

  const setFabric = (k, v) =>
    setForm((s) => ({ ...s, fabric: { ...s.fabric, [k]: v } }));
  const setCosts = (k, v) =>
    setForm((s) => ({ ...s, costs: { ...s.costs, [k]: v } }));
  const setCareDescription = (value) =>
    setForm((s) => ({
      ...s,
      care: { ...(s.care || emptyCare()), description: value },
    }));

  const addCareInstruction = () =>
    setForm((s) => ({
      ...s,
      care: {
        ...(s.care || emptyCare()),
        instructions: [
          ...((s.care && Array.isArray(s.care.instructions)
            ? s.care.instructions
            : [])),
          emptyCareInstruction(),
        ],
      },
    }));

  const updateCareInstruction = (index, key, value) =>
    setForm((s) => {
      const current = (s.care && Array.isArray(s.care.instructions)
        ? s.care.instructions
        : []
      ).slice();
      const prev = current[index] || emptyCareInstruction();
      current[index] = { ...prev, [key]: value };
      return { ...s, care: { ...(s.care || emptyCare()), instructions: current } };
    });

  const removeCareInstruction = (index) =>
    setForm((s) => ({
      ...s,
      care: {
        ...(s.care || emptyCare()),
        instructions: (s.care?.instructions || []).filter((_, i) => i !== index),
      },
    }));

  const updateVariant = (idx, fn) =>
    setForm((s) => {
      const variants = [...s.variants];
      variants[idx] = fn(variants[idx]);
      return { ...s, variants };
    });

  const addVariant = () =>
    setForm((s) => ({ ...s, variants: [...s.variants, emptyVariant()] }));
  const removeVariant = (idx) =>
    setForm((s) => ({
      ...s,
      variants:
        s.variants.length > 1
          ? s.variants.filter((_, i) => i !== idx)
          : s.variants,
    }));

  const addSize = (vIdx) =>
    updateVariant(vIdx, (v) => ({ ...v, sizes: [...v.sizes, emptySize()] }));
  const removeSize = (vIdx, sIdx) =>
    updateVariant(vIdx, (v) => ({
      ...v,
      sizes:
        v.sizes.length > 1 ? v.sizes.filter((_, i) => i !== sIdx) : v.sizes,
    }));

  const addVariantImages = (vIdx, e) => {
    const list = e.target.files;
    if (!list?.length) return;
    const { accepted: next, errors } = partitionFilesByValidator(
      list,
      validateVariantMediaFile,
    );
    setUploadValidationErrors(errors);
    if (!next.length) {
      e.target.value = "";
      return;
    }
    updateVariant(vIdx, (v) => {
      const images = normalizeVariantImagesArray([
        ...(Array.isArray(v.images) ? v.images : []),
        ...next,
      ]);
      return {
        ...v,
        images,
        color: {
          ...v.color,
          totalImages: images.length,
          isMultipleImages: images.length > 1,
        },
      };
    });
    e.target.value = "";
  };

  const removeVariantImage = (vIdx, imgIdx) =>
    updateVariant(vIdx, (v) => {
      const images = normalizeVariantImagesArray(
        (v.images || []).filter((_, i) => i !== imgIdx),
      );
      return {
        ...v,
        images,
        color: {
          ...v.color,
          totalImages: images.length,
          isMultipleImages: images.length > 1,
        },
      };
    });

  const moveVariantImage = (vIdx, imgIdx, direction) =>
    updateVariant(vIdx, (v) => {
      const images = [...(v.images || [])];
      const target = imgIdx + direction;
      if (target < 0 || target >= images.length) return v;
      [images[imgIdx], images[target]] = [images[target], images[imgIdx]];
      const normalized = normalizeVariantImagesArray(images);
      return {
        ...v,
        images: normalized,
        color: {
          ...v.color,
          totalImages: normalized.length,
          isMultipleImages: normalized.length > 1,
        },
      };
    });

  // Size chart handlers — `side` is "in" | "cm" (matches API `sizeCharts`)
  const addSizeChartHeader = (side) => {
    setForm((s) => ({
      ...s,
      sizeCharts: {
        ...s.sizeCharts,
        [side]: {
          ...s.sizeCharts[side],
          headers: [
            ...(s.sizeCharts[side].headers || []),
            { key: "", label: "" },
          ],
        },
      },
    }));
  };

  const defaultLabelSuffix = (side) => (side === "cm" ? " (cm)" : " (in)");

  const updateSizeChartHeader = (side, index, field, value) => {
    setForm((s) => {
      const chart = s.sizeCharts[side];
      const newHeaders = [...(chart.headers || [])];
      const header = { ...(newHeaders[index] || {}) };

      if (field === "key") {
        header.key = String(value || "").trim();
        if (!String(header.label || "").trim() && header.key) {
          const pretty = header.key
            .replace(/[_\-]+/g, " ")
            .replace(/\s+/g, " ")
            .trim();
          header.label =
            pretty.charAt(0).toUpperCase() +
            pretty.slice(1) +
            defaultLabelSuffix(side);
        }
      } else if (field === "label") {
        header.label = value;
        if (!String(header.key || "").trim() && String(value || "").trim()) {
          header.key = String(value)
            .toLowerCase()
            .replace(/\(.*?\)/g, "")
            .replace(/[^a-z0-9]+/gi, "_")
            .replace(/^_+|_+$/g, "");
        }
      } else {
        header[field] = value;
      }

      newHeaders[index] = header;
      return {
        ...s,
        sizeCharts: {
          ...s.sizeCharts,
          [side]: { ...chart, headers: newHeaders },
        },
      };
    });
  };

  const removeSizeChartHeader = (side, index) => {
    setForm((s) => {
      const chart = s.sizeCharts[side];
      return {
        ...s,
        sizeCharts: {
          ...s.sizeCharts,
          [side]: {
            ...chart,
            headers: (chart.headers || []).filter((_, i) => i !== index),
          },
        },
      };
    });
  };

  const addSizeChartRow = (side) => {
    setForm((s) => {
      const chart = s.sizeCharts[side];
      const measurements = {};
      (chart.headers || []).forEach((h) => {
        if (h.key) measurements[h.key] = "";
      });
      return {
        ...s,
        sizeCharts: {
          ...s.sizeCharts,
          [side]: {
            ...chart,
            rows: [...(chart.rows || []), { size: "", measurements }],
          },
        },
      };
    });
  };

  const updateSizeChartRow = (side, rowIndex, field, value) => {
    setForm((s) => {
      const chart = s.sizeCharts[side];
      const newRows = [...(chart.rows || [])];
      const row = { ...(newRows[rowIndex] || {}) };

      if (field === "size") {
        row.size = value;
      } else {
        row.measurements = {
          ...(row.measurements || {}),
          [field]: value,
        };
      }

      newRows[rowIndex] = row;
      return {
        ...s,
        sizeCharts: {
          ...s.sizeCharts,
          [side]: { ...chart, rows: newRows },
        },
      };
    });
  };

  const removeSizeChartRow = (side, index) => {
    setForm((s) => {
      const chart = s.sizeCharts[side];
      return {
        ...s,
        sizeCharts: {
          ...s.sizeCharts,
          [side]: {
            ...chart,
            rows: (chart.rows || []).filter((_, i) => i !== index),
          },
        },
      };
    });
  };

  const addSizeChartImages = (side, files) => {
    if (!files?.length) return;
    const { accepted: next, errors } = partitionFilesByValidator(
      files,
      validateMeasureImageFile,
    );
    setUploadValidationErrors(errors);
    if (!next.length) return;
    setForm((s) => {
      const chart = s.sizeCharts[side];
      return {
        ...s,
        sizeCharts: {
          ...s.sizeCharts,
          [side]: {
            ...chart,
            measureImages: [...(chart.measureImages || []), ...next],
          },
        },
      };
    });
  };

  const removeSizeChartImage = (side, index) => {
    setForm((s) => {
      const chart = s.sizeCharts[side];
      const imgs = [...(chart.measureImages || [])];
      imgs.splice(index, 1);
      return {
        ...s,
        sizeCharts: {
          ...s.sizeCharts,
          [side]: { ...chart, measureImages: imgs },
        },
      };
    });
  };

  const applySizeChartPreset = () => {
    const genderKey = SIZE_CHART_PRESETS[form.gender] ? form.gender : "unisex";
    const preset = SIZE_CHART_PRESETS[genderKey]?.[sizeChartCategory];
    if (!preset) return;
    setForm((s) => ({
      ...s,
      sizeCharts: mergeSizeChartsWithPreset(s.sizeCharts, preset),
    }));
  };

  const applyExistingSizeChartTemplate = async () => {
    if (!selectedSizeChartTemplateId) return;
    setLoading(true);
    setSubmitErrors([]);
    try {
      const res = isAdminPanel
        ? { data: sizeChartTemplates.find((t) => String(t._id) === String(selectedSizeChartTemplateId)) }
        : await getDesignerSizeChartById(selectedSizeChartTemplateId);
      const row = res?.data || res?.template || null;
      if (!row) throw new Error("Template data not found.");
      setForm((s) => ({
        ...s,
        sizeCharts: loadSizeChartsFromDesignerItem(row),
      }));
    } catch (err) {
      setSubmitErrors(extractBackendMessages(err));
    } finally {
      setLoading(false);
    }
  };

  const applyListingTemplateDescriptions = async () => {
    if (!selectedDescListingTemplateId) return;
    setLoading(true);
    setSubmitErrors([]);
    try {
      const res = isAdminPanel
        ? { data: listingTemplates.find((t) => String(t._id) === String(selectedDescListingTemplateId)) }
        : await getDesignerListingTemplateById(selectedDescListingTemplateId);
      const row = res?.data;
      if (!row) throw new Error("Template not found.");
      setForm((s) => ({
        ...s,
        shortDescription: row.shortDescription ?? s.shortDescription,
        longDescription: row.longDescription ?? s.longDescription,
        metaTitle: row.metaTitle ?? s.metaTitle,
        metaDescription: row.metaDescription ?? s.metaDescription,
        metaTagsStr:
          Array.isArray(row.metaTags) && row.metaTags.some((t) => String(t || "").trim())
            ? row.metaTags.map((t) => String(t || "").trim()).filter(Boolean).join(", ")
            : s.metaTagsStr,
      }));
    } catch (err) {
      setSubmitErrors(extractBackendMessages(err));
    } finally {
      setLoading(false);
    }
  };

  const applyListingTemplateCare = async () => {
    if (!selectedCareListingTemplateId) return;
    setLoading(true);
    setSubmitErrors([]);
    try {
      const res = isAdminPanel
        ? { data: listingTemplates.find((t) => String(t._id) === String(selectedCareListingTemplateId)) }
        : await getDesignerListingTemplateById(selectedCareListingTemplateId);
      const row = res?.data;
      if (!row) throw new Error("Template not found.");
      const care = row.care && typeof row.care === "object" ? row.care : {};
      const instructions = Array.isArray(care.instructions)
        ? care.instructions.map((inst) => {
            let iconKey = inst?.iconKey || "";
            let iconUrl = String(inst?.iconUrl || "").trim();
            if (iconKey && !iconUrl) {
              const opt = CARE_ICON_OPTIONS.find((o) => o.iconKey === iconKey);
              if (opt) iconUrl = String(opt.iconUrl || "");
            }
            return {
              iconUrl,
              iconKey,
              text: inst?.text || "",
              iconFile: null,
            };
          })
        : [];
      setForm((s) => ({
        ...s,
        care: {
          description: care.description || "",
          instructions,
        },
      }));
    } catch (err) {
      setSubmitErrors(extractBackendMessages(err));
    } finally {
      setLoading(false);
    }
  };

  const buildVariantsForPayload = () =>
    form.variants.map((variant) => {
      const imgs = Array.isArray(variant.images) ? variant.images : [];
      return {
        color: {
          ...variant.color,
          totalImages: imgs.length,
          isMultipleImages: imgs.length > 1,
        },
        sizes: (variant.sizes || []).map((s) => ({
          ...s,
          plannedQty: toNumberOrZero(s.plannedQty),
          producedQty: toNumberOrZero(s.producedQty),
        })),
        images: imgs.map((img, idx) => {
          const mediaType = inferVariantMediaType(img);
          if (isLocalPickedFile(img)) {
            return { order: idx + 1, type: mediaType, thumbnail: "" };
          }
          if (typeof img === "string" && img) {
            return {
              order: idx + 1,
              url: img,
              type: mediaType,
              thumbnail: "",
            };
          }
          if (img && typeof img === "object" && (img.url || img.imageKey || img.key)) {
            return {
              order: idx + 1,
              url: String(img.url || "").trim(),
              imageKey: String(img.imageKey || img.key || "").trim(),
              type: mediaType,
              thumbnail: img.thumbnail != null ? String(img.thumbnail) : "",
            };
          }
          return { order: idx + 1, type: "image", thumbnail: "" };
        }),
      };
    });

  const handleSave = async (e) => {
    e?.preventDefault?.();
    if (!isEdit && currentStep < 5) {
      setSubmitErrors([
        "Use Next to continue to the size chart step before saving.",
      ]);
      return;
    }
    setLoading(true);
    setSubmitErrors([]);
    try {
      const careDescription = String(form.care?.description || "").trim();
      const careInstructions = Array.isArray(form.care?.instructions)
        ? form.care.instructions
        : [];
      if (!careDescription) {
        throw new Error("Care description is required.");
      }
      if (careInstructions.length === 0) {
        throw new Error("Add at least one care instruction.");
      }
      for (let i = 0; i < careInstructions.length; i += 1) {
        const inst = careInstructions[i] || {};
        if (!String(inst.text || "").trim()) {
          throw new Error(`Care instruction ${i + 1}: text is required.`);
        }
        const hasIconRef = String(inst.iconKey || "").trim().length > 0;
        const hasIconFile = isLocalPickedFile(inst.iconFile);
        const hasIconUrl = String(inst.iconUrl || "").trim().length > 0;
        if (!hasIconRef && !hasIconFile && !hasIconUrl) {
          throw new Error(
            `Care instruction ${i + 1}: icon is required (select reference icon or upload custom icon).`,
          );
        }
      }

      const employeeId = String(form.employeeId || "").trim();
      if (!employeeId) {
        throw new Error("Employee ID is required.");
      }

      const formData = new FormData();
      formData.append("StyleNumber", form.StyleNumber);
      formData.append("styleName", form.styleName || "");
      formData.append("designerName", form.designerName);
      formData.append("employeeId", employeeId);
      formData.append("longDescription", form.longDescription || "");
      formData.append("shortDescription", form.shortDescription || "");
      formData.append("metaTitle", form.metaTitle || "");
      formData.append("metaDescription", form.metaDescription || "");
      formData.append("metaTags", form.metaTagsStr || "");
      formData.append("productType", form.productType);
      const productTypeCode = String(form.productTypeCode || "").trim().toUpperCase();
      if (!productTypeCode) {
        throw new Error(
          "Product type code is required. Select a category from the list or enter the CATEGORY code if the list is empty.",
        );
      }
      formData.append("productTypeCode", productTypeCode);
      const categoryId = String(form.categoryId || "").trim();
      const subcategoryId = String(form.subcategoryId || "").trim();
      if (!categoryId) {
        throw new Error("Primary category is required.");
      }
      if (!subcategoryId) {
        throw new Error("Primary subcategory is required.");
      }
      formData.append("categoryId", categoryId);
      formData.append("subcategoryId", subcategoryId);
      const secondaryCategoryId = normalizeIdList(form.secondaryCategoryId).filter(
        (id) => id !== categoryId,
      );
      const secondarySubcategoryId = normalizeIdList(form.secondarySubcategoryId).filter(
        (id) => id !== subcategoryId,
      );
      formData.append("secondaryCategoryId", JSON.stringify(secondaryCategoryId));
      formData.append(
        "secondarySubcategoryId",
        JSON.stringify(secondarySubcategoryId),
      );
      formData.append("fitType", form.fitType);
      formData.append("gender", form.gender);
      formData.append("defaultColor", form.defaultColor || "");
      formData.append("mrp", String(toNumberOrZero(form.mrp)));
      formData.append(
        "discountPrice",
        String(toNumberOrZero(form.discountPrice)),
      );
      const normalizedFabric = {
        ...form.fabric,
        gsm: toNumberOrZero(form.fabric?.gsm),
        meter: toNumberOrZero(form.fabric?.meter),
        costPerMeter: toNumberOrZero(form.fabric?.costPerMeter),
      };
      const normalizedCosts = {
        ...form.costs,
        trimCost: toNumberOrZero(form.costs?.trimCost),
        stitchingCost: toNumberOrZero(form.costs?.stitchingCost),
        finishingCost: toNumberOrZero(form.costs?.finishingCost),
      };

      formData.append("fabric", JSON.stringify(normalizedFabric));
      formData.append("costs", JSON.stringify(normalizedCosts));
      const payloadCareInstructions = (form.care?.instructions || []).map((inst) => ({
        text: inst?.text || "",
        iconKey: inst?.iconKey || "",
        iconUrl: inst?.iconUrl || "",
      }));
      formData.append(
        "care",
        JSON.stringify({
          description: careDescription,
          instructions: payloadCareInstructions,
        }),
      );
      formData.append("variants", JSON.stringify(buildVariantsForPayload()));

      const buildChartPayload = (side) => {
        const chart = form.sizeCharts[side];
        const cleanedHeaders = (chart.headers || []).filter(
          (h) => h && h.key && String(h.key).trim(),
        );
        const headerKeys = cleanedHeaders.map((h) => String(h.key).trim());
        const cleanedRows = (chart.rows || [])
          .filter((row) => {
            if (!row || !row.size || !String(row.size).trim()) return false;
            const measurements = row.measurements || {};
            return headerKeys.every((key) =>
              Number.isFinite(Number(measurements[key])),
            );
          })
          .map((row) => ({
            size: String(row.size).trim(),
            measurements: headerKeys.reduce((acc, key) => {
              acc[key] = Number(row.measurements?.[key]);
              return acc;
            }, {}),
          }));
        const cleanedMeasureImage = (chart.measureImages || [])
          .map((img, idx) => {
            if (isLocalPickedFile(img)) {
              return {
                imageKey: `${side === "in" ? "measureImagesIn" : "measureImagesCm"}/${idx}`,
              };
            }
            if (typeof img === "string" && String(img).trim()) {
              return { url: String(img).trim() };
            }
            if (img && typeof img === "object") {
              const url = String(img.url || "").trim();
              const imageKey = String(img.imageKey || "").trim();
              const isUploadSlotPlaceholder =
                imageKey.startsWith("measureImagesIn/") ||
                imageKey.startsWith("measureImagesCm/");
              if (url || (imageKey && !isUploadSlotPlaceholder)) {
                return { url, imageKey };
              }
            }
            return null;
          })
          .filter(Boolean);
        return {
          headers: cleanedHeaders,
          rows: cleanedRows,
          measureImage: cleanedMeasureImage,
        };
      };

      const sizeChartsPayload = {
        in: buildChartPayload("in"),
        cm: buildChartPayload("cm"),
      };
      if (
        !chartMeetsRequirement(sizeChartsPayload.in) &&
        !chartMeetsRequirement(sizeChartsPayload.cm)
      ) {
        throw new Error(
          "Add a size chart: upload a size chart image or enter the sizes manually (IN or CM).",
        );
      }
      formData.append("sizeCharts", JSON.stringify(sizeChartsPayload));
      if (selectedSizeChartTemplateId) {
        formData.append("sizeChartTemplateId", selectedSizeChartTemplateId);
      }

      (form.sizeCharts.in.measureImages || []).forEach((img) => {
        if (isLocalPickedFile(img)) formData.append("measureImagesIn", img);
      });
      (form.sizeCharts.cm.measureImages || []).forEach((img) => {
        if (isLocalPickedFile(img)) formData.append("measureImagesCm", img);
      });

      form.variants.forEach((variant) => {
        const colorName = variant.color.name?.trim();
        if (!colorName) return;
        (variant.images || []).forEach((img, index) => {
          if (!isLocalPickedFile(img)) return;
          if (isEdit && id) {
            formData.append(`variants[${colorName}][${index}]`, img);
          } else {
            formData.append(`variants[${colorName}]`, img);
          }
        });
      });

      (form.care?.instructions || []).forEach((inst, idx) => {
        if (isLocalPickedFile(inst?.iconFile)) {
          formData.append(`careInstructionIcons[${idx}]`, inst.iconFile);
        }
      });

      if (isEdit) await saveInventoryItem(id, formData);
      else await createDesignerItem(formData);
      navigate(inventoryListPath);
    } catch (err) {
      const msgs = extractBackendMessages(err);
      setSubmitErrors(
        msgs.length
          ? msgs
          : ["Save failed. Check required fields and inventory codes."],
      );
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    handleSave(e);
  };

  const subcategoryTabs = useMemo(() => {
    const tabs = [];
    if (form.categoryId) {
      const cat = catalogCategories.find((c) => String(c._id) === String(form.categoryId));
      const catLabel = cat ? catalogCategoryLabel(cat) : "Primary";
      tabs.push({
        key: "primary",
        categoryId: String(form.categoryId),
        label: `${catLabel} (primary)`,
        mode: "single",
      });
    }
    for (const cid of form.secondaryCategoryId || []) {
      const cat = catalogCategories.find((c) => String(c._id) === String(cid));
      tabs.push({
        key: String(cid),
        categoryId: String(cid),
        label: cat ? catalogCategoryLabel(cat) : String(cid),
        mode: "multi",
      });
    }
    return tabs;
  }, [form.categoryId, form.secondaryCategoryId, catalogCategories]);

  useEffect(() => {
    if (subcategoryTabs.length === 0) {
      setActiveSubcategoryTab("primary");
      return;
    }
    const keys = subcategoryTabs.map((t) => t.key);
    if (!keys.includes(activeSubcategoryTab)) {
      setActiveSubcategoryTab(keys[0]);
    }
  }, [subcategoryTabs, activeSubcategoryTab]);

  const countSubsOnTab = useCallback(
    (tab) => {
      if (tab.mode === "single") {
        return form.subcategoryId ? 1 : 0;
      }
      const subs = secondarySubcategoriesByCategory[tab.categoryId] || [];
      const ids = new Set(subs.map((s) => String(s._id)));
      return (form.secondarySubcategoryId || []).filter((id) => ids.has(String(id))).length;
    },
    [
      form.subcategoryId,
      form.secondarySubcategoryId,
      secondarySubcategoriesByCategory,
    ],
  );

  const toggleSecondaryCategory = useCallback(
    (catId) => {
      const id = String(catId || "");
      if (!id || id === String(form.categoryId || "")) return;
      setForm((s) => {
        const current = Array.isArray(s.secondaryCategoryId)
          ? [...s.secondaryCategoryId]
          : [];
        if (current.includes(id)) {
          const subs = secondarySubcategoriesByCategory[id] || [];
          const removeSubIds = new Set(subs.map((sub) => String(sub._id)));
          if (activeSubcategoryTab === id) setActiveSubcategoryTab("primary");
          return {
            ...s,
            secondaryCategoryId: current.filter((x) => x !== id),
            secondarySubcategoryId: (s.secondarySubcategoryId || []).filter(
              (subId) => !removeSubIds.has(String(subId)),
            ),
          };
        }
        setActiveSubcategoryTab(id);
        return { ...s, secondaryCategoryId: [...current, id] };
      });
    },
    [form.categoryId, secondarySubcategoriesByCategory, activeSubcategoryTab],
  );

  const toggleSecondarySubcategory = useCallback(
    (subId) => {
      const id = String(subId || "");
      if (!id || id === String(form.subcategoryId || "")) return;
      setForm((s) => {
        const current = Array.isArray(s.secondarySubcategoryId)
          ? [...s.secondarySubcategoryId]
          : [];
        if (current.includes(id)) {
          return {
            ...s,
            secondarySubcategoryId: current.filter((x) => x !== id),
          };
        }
        return { ...s, secondarySubcategoryId: [...current, id] };
      });
    },
    [form.subcategoryId],
  );

  const categorySelectOptions = useMemo(() => {
    const list = [...catalogCategories];
    if (
      form.categoryId &&
      !list.some((c) => String(c._id) === String(form.categoryId))
    ) {
      list.unshift({
        _id: form.categoryId,
        name: `Selected (${String(form.categoryId).slice(-6)})`,
      });
    }
    return list;
  }, [catalogCategories, form.categoryId]);

  const primarySubcategoryRadioOptions = useMemo(() => {
    const list = [...primarySubcategories];
    if (
      form.subcategoryId &&
      !list.some((s) => String(s._id) === String(form.subcategoryId))
    ) {
      list.unshift({
        _id: form.subcategoryId,
        name: `Selected (${String(form.subcategoryId).slice(-6)})`,
      });
    }
    return list;
  }, [primarySubcategories, form.subcategoryId]);

  const secondaryCategoryCheckboxOptions = useMemo(
    () =>
      categorySelectOptions.filter(
        (cat) => String(cat._id) !== String(form.categoryId || ""),
      ),
    [categorySelectOptions, form.categoryId],
  );

  const activeSecondarySubcategoryOptions = useMemo(() => {
    if (!activeSecondaryCategoryId) return [];
    const list = secondarySubcategoriesByCategory[activeSecondaryCategoryId] || [];
    const merged = [...list];
    for (const sid of form.secondarySubcategoryId || []) {
      if (merged.some((s) => String(s._id) === String(sid))) continue;
      merged.unshift({
        _id: sid,
        name: `Selected (${String(sid).slice(-6)})`,
      });
    }
    return merged.filter(
      (sub) => String(sub._id) !== String(form.subcategoryId || ""),
    );
  }, [
    activeSecondaryCategoryId,
    secondarySubcategoriesByCategory,
    form.secondarySubcategoryId,
    form.subcategoryId,
  ]);

  const fieldClass =
    "w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";
  const activePreset =
    SIZE_CHART_PRESETS[form.gender]?.[sizeChartCategory] ||
    SIZE_CHART_PRESETS.unisex?.[sizeChartCategory];
  const chartStatus = (() => {
    const normalizePreview = (side) => {
      const chart = form.sizeCharts?.[side] || {};
      const headers = (chart.headers || []).filter(
        (h) => h && String(h.key || "").trim(),
      );
      const keys = headers.map((h) => String(h.key).trim());
      const rows = (chart.rows || [])
        .filter((row) => row && String(row.size || "").trim())
        .map((row) => ({
          size: String(row.size || "").trim(),
          // raw values: blank cells must stay blank for chartMeetsRequirement
          measurements: keys.reduce((acc, key) => {
            acc[key] = row.measurements?.[key];
            return acc;
          }, {}),
        }));
      const measureImage = (chart.measureImages || [])
        .map((img) => {
          if (isLocalPickedFile(img)) return { imageKey: "local-upload" };
          if (typeof img === "string" && String(img).trim()) {
            return { url: String(img).trim() };
          }
          if (img && typeof img === "object") {
            const url = String(img.url || "").trim();
            const imageKey = String(img.imageKey || "").trim();
            const isUploadSlotPlaceholder =
              imageKey.startsWith("measureImagesIn/") ||
              imageKey.startsWith("measureImagesCm/");
            if (url || (imageKey && !isUploadSlotPlaceholder)) {
              return { url, imageKey };
            }
          }
          return null;
        })
        .filter(Boolean);
      return { headers, rows, measureImage };
    };
    const inPreview = normalizePreview("in");
    const cmPreview = normalizePreview("cm");
    const inValid = chartMeetsRequirement(inPreview);
    const cmValid = chartMeetsRequirement(cmPreview);
    const inSummary = chartSideSummary(inPreview);
    const cmSummary = chartSideSummary(cmPreview);
    return {
      inValid,
      cmValid,
      anyValid: (inValid || cmValid) && !inSummary.partial && !cmSummary.partial,
      inSummary,
      cmSummary,
    };
  })();
  const steps = [
    { id: 1, label: "Core" },
    { id: 2, label: "Fabric & Costs" },
    { id: 3, label: "Care" },
    { id: 4, label: "Variants" },
    { id: 5, label: "Size Chart & Save" },
  ];
  const validateStep = (step) => {
    if (step === 1) {
      const errors = [];
      if (!String(form.StyleNumber || "").trim()) errors.push("Style number is required.");
      if (!String(form.styleName || "").trim()) errors.push("Style name is required.");
      if (!String(form.designerName || "").trim()) errors.push("Designer name is required.");
      if (!String(form.employeeId || "").trim()) errors.push("Employee ID is required.");
      if (!String(form.productTypeCode || "").trim()) {
        errors.push("Product type code is required.");
      }
      if (!String(form.categoryId || "").trim()) {
        errors.push("Primary category is required.");
      }
      if (!String(form.subcategoryId || "").trim()) {
        errors.push("Primary subcategory is required.");
      }
      if (!String(form.fitType || "").trim()) errors.push("Fit type is required.");
      if (!String(form.shortDescription || "").trim()) {
        errors.push("Short description is required.");
      }
      if (!String(form.longDescription || "").trim()) {
        errors.push("Long description is required.");
      }
      return errors;
    }
    if (step === 2) return [];
    if (step === 3) {
      const errors = [];
      if (!String(form.care?.description || "").trim()) {
        errors.push("Care description is required.");
      }
      const instructions = Array.isArray(form.care?.instructions)
        ? form.care.instructions
        : [];
      if (instructions.length === 0) {
        errors.push("Add at least one care instruction.");
      }
      instructions.forEach((inst, idx) => {
        if (!String(inst?.text || "").trim()) {
          errors.push(`Care instruction ${idx + 1}: text is required.`);
        }
        const hasIconRef = String(inst?.iconKey || "").trim().length > 0;
        const hasIconFile = isLocalPickedFile(inst?.iconFile);
        const hasIconUrl = String(inst?.iconUrl || "").trim().length > 0;
        if (!hasIconRef && !hasIconFile && !hasIconUrl) {
          errors.push(`Care instruction ${idx + 1}: icon is required.`);
        }
      });
      return errors;
    }
    if (step === 4) {
      const errors = [];
      const variants = Array.isArray(form.variants) ? form.variants : [];
      if (variants.length === 0) errors.push("Add at least one variant.");
      variants.forEach((variant, idx) => {
        if (!String(variant?.color?.name || "").trim()) {
          errors.push(`Variant ${idx + 1}: color name is required.`);
        }
        if (!String(variant?.color?.hex || "").trim()) {
          errors.push(`Variant ${idx + 1}: color hex is required.`);
        }
        const sizes = Array.isArray(variant?.sizes) ? variant.sizes : [];
        if (sizes.length === 0) {
          errors.push(`Variant ${idx + 1}: add at least one size.`);
        }
        sizes.forEach((s, sIdx) => {
          if (!String(s?.size || "").trim()) {
            errors.push(`Variant ${idx + 1} size ${sIdx + 1}: size is required.`);
          }
        });
      });
      return errors;
    }
    if (step === 5) {
      return chartStatus.anyValid
        ? []
        : [
            "Add a size chart: upload a size chart image or enter the sizes manually (IN or CM). Every size row you start needs all columns filled.",
          ];
    }
    return [];
  };
  const canMoveToStep = (targetStep) => {
    if (targetStep <= currentStep) return true;
    for (let s = 1; s < targetStep; s += 1) {
      const errors = validateStep(s);
      if (errors.length > 0) {
        setSubmitErrors(errors);
        setCurrentStep(s);
        return false;
      }
    }
    return true;
  };
  const goToStep = (targetStep) => {
    setSubmitErrors([]);
    if (canMoveToStep(targetStep)) {
      setCurrentStep(targetStep);
    }
  };
  const goNextStep = () => {
    const errors = validateStep(currentStep);
    if (errors.length > 0) {
      setSubmitErrors(errors);
      return;
    }
    setSubmitErrors([]);
    const nextStep = Math.min(steps.length, currentStep + 1);
    // Defer so the footer does not swap Next → Save under the same click.
    window.setTimeout(() => setCurrentStep(nextStep), 0);
  };
  const handleFormKeyDown = (e) => {
    // Prevent accidental submit via Enter while user is still filling earlier steps.
    if (
      e.key === "Enter" &&
      currentStep < steps.length &&
      e.target &&
      e.target.tagName !== "TEXTAREA"
    ) {
      e.preventDefault();
    }
  };
  const stepErrors = {
    1: validateStep(1),
    2: validateStep(2),
    3: validateStep(3),
    4: validateStep(4),
    5: validateStep(5),
  };
  const isStepComplete = (stepId) => (stepErrors[stepId] || []).length === 0;

  if (loadItem) {
    return (
      <div className="max-w-6xl space-y-3">
        {isEdit ? (
          <button
            type="button"
            onClick={() => navigate(inventoryListPath)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-200 bg-white text-indigo-800 shadow-sm hover:bg-indigo-50"
            aria-label="Back to inventory"
            title="Back to inventory"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        ) : null}
        <div className="flex items-center gap-2 text-sm text-indigo-800">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading item…
        </div>
      </div>
    );
  }

  if (isEdit && loadItemErrors.length > 0) {
    return (
      <div className="max-w-2xl space-y-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
        <p className="font-semibold">Could not load this item</p>
        <ul className="list-disc space-y-1 pl-5">
          {loadItemErrors.map((msg, idx) => (
            <li key={idx}>{msg}</li>
          ))}
        </ul>
        <button
          type="button"
          className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-rose-800 hover:bg-rose-100"
          onClick={() => navigate(inventoryListPath)}
        >
          Back to inventory
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl space-y-3">
      <div className="flex items-start gap-2">
        {isEdit ? (
          <button
            type="button"
            onClick={() => navigate(inventoryListPath)}
            className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-indigo-200 bg-white text-indigo-800 shadow-sm hover:bg-indigo-50"
            aria-label="Back to inventory"
            title="Back to inventory"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        ) : null}
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold tracking-tight">
            {isAdminPanel
              ? "Edit item (approval)"
              : isEdit
                ? "Edit item"
                : "Create item"}
          </h1>
          <p className="text-xs text-gray-500">
            All fields sync with designer inventory on the server. Use product type
            codes for SKU generation and store categories for catalog navigation
            (primary plus optional secondary).
          </p>
        </div>
      </div>

      <form
        onSubmit={onSubmit}
        onKeyDown={handleFormKeyDown}
        className="space-y-3 rounded-xl border border-indigo-100 bg-linear-to-br from-white to-indigo-50/25 p-3 shadow-sm"
      >
        {submitErrors.length > 0 ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
            <p className="font-semibold text-rose-950">
              Could not save — please fix the following:
            </p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-rose-800">
              {submitErrors.map((msg, idx) => (
                <li key={idx}>{msg}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {uploadValidationErrors.length > 0 ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
            <p className="font-semibold text-rose-950">Upload not allowed:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-rose-800">
              {uploadValidationErrors.map((msg, idx) => (
                <li key={idx}>{msg}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {codeLoadError ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {codeLoadError} You can still type values manually.
          </div>
        ) : null}
        <div className="rounded-lg border border-indigo-100 bg-white p-2">
          <div className="mb-1 flex items-center justify-between">
            <p className="text-xs font-semibold text-indigo-900">
              Step {currentStep} of {steps.length}
            </p>
            <p className="text-xs text-gray-600">{steps[currentStep - 1]?.label}</p>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
            {steps.map((step) => (
              <button
                key={step.id}
                type="button"
                onClick={() => goToStep(step.id)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                  currentStep === step.id
                    ? "bg-indigo-600 text-white"
                    : isStepComplete(step.id)
                      ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  {step.label}
                  {isStepComplete(step.id) ? (
                    <span
                      className={`text-[10px] ${
                        currentStep === step.id ? "text-emerald-100" : "text-emerald-700"
                      }`}
                      aria-hidden="true"
                    >
                      ✓
                    </span>
                  ) : null}
                </span>
              </button>
            ))}
          </div>
        </div>
        {!isEdit && currentStep === 1 ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
            <p className="mb-2 text-xs font-semibold text-slate-800">
              Create mode
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCreateMode("scratch")}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  createMode === "scratch"
                    ? "border-indigo-300 bg-indigo-100 text-indigo-900"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                Create from scratch
              </button>
              <button
                type="button"
                onClick={() => setCreateMode("import")}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  createMode === "import"
                    ? "border-indigo-300 bg-indigo-100 text-indigo-900"
                    : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                }`}
              >
                Import existing
              </button>
            </div>
            {createMode === "import" ? (
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                <select
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm"
                  value={selectedImportItemId}
                  onChange={(e) => setSelectedImportItemId(e.target.value)}
                  disabled={importLoading}
                >
                  <option value="">
                    {importLoading
                      ? "Loading items..."
                      : "Select an existing item"}
                  </option>
                  {importItems.map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.StyleNumber} - {item.styleName || "Untitled"} (
                      {item.productType || "No product type"})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={importSelectedItem}
                  disabled={loading || importLoading || !selectedImportItemId}
                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-800 hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Import to form
                </button>
              </div>
            ) : null}
            {createMode === "import" ? (
              <p className="mt-1.5 text-[11px] leading-snug text-slate-600">
                Import copies short/long descriptions, fabric, costs, care, variants, and size
                charts. Per-size SKU and barcode are cleared so the server can assign new values.
              </p>
            ) : null}
          </div>
        ) : null}
        {currentStep === 1 ? (
          <>
        <h2 className="border-l-4 border-indigo-500 pl-2 text-sm font-semibold text-indigo-900">
          Core
        </h2>
        {isEdit && readOnlyListed !== null ? (
          <p className="text-xs text-gray-600">
            Catalog listing (set by admin):{" "}
            <span
              className={
                readOnlyListed ? "font-medium text-teal-800" : "text-gray-500"
              }
            >
              {readOnlyListed ? "Listed" : "Not listed"}
            </span>
          </p>
        ) : null}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["StyleNumber", "Style number", true],
            ["styleName", "Style name", true],
            ["designerName", "Designer name", true],
            ["employeeId", "Employee ID", true],
          ].map(([key, label, req]) => (
            <div key={key}>
              <label className="mb-0.5 block text-xs font-medium text-gray-700">
                {label}
              </label>
              <input
                className={fieldClass}
                value={form[key] || ""}
                onChange={(e) => {
                  const value =
                    key === "employeeId"
                      ? e.target.value.replace(/\s+/g, "")
                      : e.target.value;
                  setForm((s) => ({ ...s, [key]: value }));
                }}
                required={req}
              />
            </div>
          ))}
          {productTypeOptions.length === 0 && !codeLoading ? (
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="mb-0.5 block text-xs font-medium text-gray-700">
                Product type code (CATEGORY)
              </label>
              <input
                className={fieldClass}
                value={form.productTypeCode}
                onChange={(e) =>
                  setForm((s) => ({
                    ...s,
                    productTypeCode: e.target.value.trim().toUpperCase(),
                  }))
                }
                required
                placeholder="e.g. SHIRT (must match active inventory CATEGORY code)"
              />
              <p className="mt-0.5 text-[11px] text-gray-500">
                No category list loaded — enter the code from admin inventory codes. Display name is set by the server from this code.
              </p>
            </div>
          ) : (
            <SearchableCodeSelect
              label="Product type"
              required
              value={form.productTypeCode}
              buttonDisplay={
                form.productType && form.productTypeCode
                  ? `${form.productType} (${form.productTypeCode})`
                  : form.productType || form.productTypeCode || ""
              }
              options={productTypeOptions}
              loading={codeLoading}
              placeholder="Select category code"
              onChange={(code) => {
                const opt = productTypeOptions.find((o) => o.value === code);
                setForm((s) => ({
                  ...s,
                  productTypeCode: code,
                  productType: opt?.label || (code ? s.productType : ""),
                }));
              }}
            />
          )}
          <SearchableCodeSelect
            label="Fit type"
            required
            value={form.fitType}
            options={fitTypeOptions}
            loading={codeLoading}
            placeholder="Select fit type"
            onChange={(val) => setForm((s) => ({ ...s, fitType: val }))}
          />
          <SearchableCodeSelect
            label="Color code"
            required={false}
            value={form.defaultColor}
            options={colorCodeOptions}
            loading={codeLoading}
            placeholder="Select color code"
            onChange={(val) => setForm((s) => ({ ...s, defaultColor: val }))}
          />
          <div>
            <label className="mb-0.5 block text-xs font-medium text-gray-700">
              Gender
            </label>
            <select
              className={fieldClass}
              value={form.gender}
              onChange={(e) =>
                setForm((s) => ({ ...s, gender: e.target.value }))
              }
            >
              <option value="men">men</option>
              <option value="women">women</option>
              <option value="unisex">unisex</option>
              <option value="kids">kids</option>
            </select>
          </div>
          <div>
            <label className="mb-0.5 block text-xs font-medium text-gray-700">
              MRP
            </label>
            <input
              type="number"
              min="0"
              className={fieldClass}
              value={form.mrp}
              onChange={(e) => setForm((s) => ({ ...s, mrp: e.target.value }))}
            />
          </div>
          <div>
            <label className="mb-0.5 block text-xs font-medium text-gray-700">
              Discount price
            </label>
            <input
              type="number"
              min="0"
              className={fieldClass}
              value={form.discountPrice}
              onChange={(e) =>
                setForm((s) => ({ ...s, discountPrice: e.target.value }))
              }
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3 rounded-lg border border-indigo-100 bg-indigo-50/40 p-3">
            <h3 className="mb-2 text-xs font-semibold text-indigo-900">
              Store categories
            </h3>
            <p className="mb-2 text-[11px] leading-snug text-gray-600">
              Choose one primary category and subcategory for navigation. Add
              optional secondary categories and subcategories for cross-listing.
            </p>
            <div>
              <label className="mb-0.5 block text-xs font-medium text-gray-700">
                Search categories
              </label>
              <input
                type="search"
                className={fieldClass}
                placeholder="Search by name…"
                value={categorySearch}
                onChange={(e) => setCategorySearch(e.target.value)}
              />
            </div>
            <div className="mt-2">
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Primary category (pick one)
              </label>
              <div className="max-h-36 overflow-y-auto rounded-lg border border-gray-200 bg-white p-2">
                {catalogCategoriesLoading ? (
                  <p className="text-[11px] text-gray-500">Loading categories…</p>
                ) : categorySelectOptions.length === 0 ? (
                  <p className="text-[11px] text-gray-500">
                    No categories found. Try another search or page.
                  </p>
                ) : (
                  categorySelectOptions.map((cat) => (
                    <label
                      key={cat._id}
                      className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-indigo-50"
                    >
                      <input
                        type="radio"
                        name="primaryCategory"
                        checked={String(form.categoryId) === String(cat._id)}
                        disabled={catalogCategoriesLoading}
                        onChange={() => {
                          const nextId = String(cat._id);
                          setActiveSubcategoryTab("primary");
                          setSubcategoryPage(1);
                          setForm((s) => ({
                            ...s,
                            categoryId: nextId,
                            subcategoryId: "",
                            secondaryCategoryId: (
                              s.secondaryCategoryId || []
                            ).filter((id) => String(id) !== nextId),
                          }));
                        }}
                      />
                      <span>{catalogCategoryLabel(cat)}</span>
                    </label>
                  ))
                )}
              </div>
              <CatalogListPager
                page={categoryPage}
                totalPages={categoryTotalPages}
                disabled={catalogCategoriesLoading}
                onPageChange={setCategoryPage}
              />
            </div>

            <div className="mt-3">
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Secondary categories (optional)
              </label>
              {form.secondaryCategoryId?.length > 0 ? (
                <div className="mb-2 flex flex-wrap gap-1">
                  {form.secondaryCategoryId.map((cid) => {
                    const cat = categorySelectOptions.find(
                      (c) => String(c._id) === String(cid),
                    );
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => toggleSecondaryCategory(cid)}
                        className="rounded-full border border-indigo-200 bg-white px-2 py-0.5 text-[11px] text-indigo-800 hover:bg-indigo-100"
                      >
                        {cat ? catalogCategoryLabel(cat) : cid} ×
                      </button>
                    );
                  })}
                </div>
              ) : null}
              <div className="max-h-36 overflow-y-auto rounded-lg border border-gray-200 bg-white p-2">
                {catalogCategoriesLoading ? (
                  <p className="text-[11px] text-gray-500">Loading…</p>
                ) : secondaryCategoryCheckboxOptions.length === 0 ? (
                  <p className="text-[11px] text-gray-500">
                    {form.categoryId
                      ? "No other categories on this page. Try search or another page."
                      : "Select a primary category to pick secondaries."}
                  </p>
                ) : (
                  secondaryCategoryCheckboxOptions.map((cat) => (
                    <label
                      key={cat._id}
                      className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-indigo-50"
                    >
                      <input
                        type="checkbox"
                        checked={(form.secondaryCategoryId || []).includes(cat._id)}
                        onChange={() => toggleSecondaryCategory(cat._id)}
                      />
                      <span>{catalogCategoryLabel(cat)}</span>
                    </label>
                  ))
                )}
              </div>
              <CatalogListPager
                page={categoryPage}
                totalPages={categoryTotalPages}
                disabled={catalogCategoriesLoading}
                onPageChange={setCategoryPage}
              />
            </div>

            {subcategoryTabs.length > 0 ? (
              <div className="mt-3">
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Subcategories
                </label>
                <p className="mb-2 text-[11px] leading-snug text-gray-600">
                  Use a tab for each category (e.g. Men, Women). Pick one subcategory on the
                  primary tab; you can select multiple on other tabs.
                </p>
                <div
                  className="flex flex-wrap gap-1 border-b border-indigo-100 pb-1"
                  role="tablist"
                  aria-label="Subcategories by category"
                >
                  {subcategoryTabs.map((tab) => {
                    const active = activeSubcategoryTab === tab.key;
                    const count = countSubsOnTab(tab);
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveSubcategoryTab(tab.key)}
                        className={`rounded-t-lg px-2.5 py-1.5 text-[11px] font-medium transition sm:text-xs ${
                          active
                            ? "bg-white text-indigo-900 shadow-sm ring-1 ring-indigo-200"
                            : "text-indigo-700 hover:bg-indigo-100/80"
                        }`}
                      >
                        {tab.label}
                        {count > 0 ? (
                          <span className="ml-1 rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] text-white">
                            {count}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
                <div className="rounded-b-lg rounded-tr-lg border border-indigo-100 bg-white p-3">
                  {subcategoryTabs.map((tab) => {
                    if (activeSubcategoryTab !== tab.key) return null;
                    if (tab.mode === "single") {
                      return (
                        <div key={tab.key} role="tabpanel">
                          <label className="mb-0.5 block text-xs font-medium text-gray-700">
                            Search subcategories
                          </label>
                          <input
                            type="search"
                            className={`${fieldClass} mb-2`}
                            placeholder="Search by name…"
                            value={subcategorySearch}
                            onChange={(e) => setSubcategorySearch(e.target.value)}
                          />
                          <label className="mb-1 block text-xs font-medium text-gray-700">
                            Primary subcategory (pick one)
                          </label>
                          <div className="max-h-36 overflow-y-auto rounded-lg border border-gray-200 bg-white p-2">
                            {primarySubcategoriesLoading ? (
                              <p className="text-[11px] text-gray-500">
                                Loading subcategories…
                              </p>
                            ) : primarySubcategoryRadioOptions.length === 0 ? (
                              <p className="text-[11px] text-gray-500">
                                No subcategories on this page. Try search or another page.
                              </p>
                            ) : (
                              primarySubcategoryRadioOptions.map((sub) => (
                                <label
                                  key={sub._id}
                                  className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-indigo-50"
                                >
                                  <input
                                    type="radio"
                                    name="primarySubcategory"
                                    checked={
                                      String(form.subcategoryId) === String(sub._id)
                                    }
                                    disabled={
                                      primarySubcategoriesLoading ||
                                      catalogCategoriesLoading
                                    }
                                    onChange={() => {
                                      const nextId = String(sub._id);
                                      setForm((s) => ({
                                        ...s,
                                        subcategoryId: nextId,
                                        secondarySubcategoryId: (
                                          s.secondarySubcategoryId || []
                                        ).filter((id) => String(id) !== nextId),
                                      }));
                                    }}
                                  />
                                  <span>{catalogSubcategoryLabel(sub)}</span>
                                </label>
                              ))
                            )}
                          </div>
                          <CatalogListPager
                            page={subcategoryPage}
                            totalPages={subcategoryTotalPages}
                            disabled={primarySubcategoriesLoading}
                            onPageChange={setSubcategoryPage}
                          />
                        </div>
                      );
                    }
                    const subs = activeSecondarySubcategoryOptions;
                    const cat = categorySelectOptions.find(
                      (c) => String(c._id) === tab.categoryId,
                    );
                    return (
                      <div key={tab.key} role="tabpanel">
                        <p className="mb-2 text-[11px] text-gray-600">
                          Optional: select one or more subcategories under{" "}
                          <span className="font-medium text-indigo-900">
                            {cat ? catalogCategoryLabel(cat) : tab.label}
                          </span>
                          .
                        </p>
                        <input
                          type="search"
                          className={`${fieldClass} mb-2`}
                          placeholder="Search subcategories…"
                          value={tabSubcategorySearch}
                          onChange={(e) => setTabSubcategorySearch(e.target.value)}
                        />
                        {tabSubcategoriesLoading ? (
                          <p className="text-xs text-gray-500">Loading subcategories…</p>
                        ) : subs.length === 0 ? (
                          <p className="text-xs text-gray-500">
                            {debouncedTabSubcategorySearch
                              ? "No subcategories match your search."
                              : "No subcategories on this page."}
                          </p>
                        ) : (
                          <div className="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-gray-100 p-1">
                            {subs.map((sub) => (
                              <label
                                key={sub._id}
                                className="flex cursor-pointer items-center gap-2 rounded px-1 py-1.5 text-sm hover:bg-indigo-50"
                              >
                                <input
                                  type="checkbox"
                                  checked={(form.secondarySubcategoryId || []).some(
                                    (id) => String(id) === String(sub._id),
                                  )}
                                  onChange={() => toggleSecondarySubcategory(sub._id)}
                                />
                                <span>{catalogSubcategoryLabel(sub)}</span>
                              </label>
                            ))}
                          </div>
                        )}
                        <CatalogListPager
                          page={tabSubcategoryPage}
                          totalPages={tabSubcategoryTotalPages}
                          disabled={tabSubcategoriesLoading}
                          onPageChange={setTabSubcategoryPage}
                        />
                      </div>
                    );
                  })}
                </div>
                {(form.secondarySubcategoryId || []).length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1">
                    <span className="w-full text-[11px] font-medium text-gray-600">
                      Selected secondary subcategories:
                    </span>
                    {form.secondarySubcategoryId.map((sid) => {
                      let label = sid;
                      for (const catId of form.secondaryCategoryId || []) {
                        const sub = (secondarySubcategoriesByCategory[catId] || []).find(
                          (x) => String(x._id) === String(sid),
                        );
                        if (sub) {
                          label = catalogSubcategoryLabel(sub);
                          break;
                        }
                      }
                      return (
                        <button
                          key={sid}
                          type="button"
                          onClick={() => toggleSecondarySubcategory(sid)}
                          className="rounded-full border border-indigo-200 bg-white px-2 py-0.5 text-[11px] text-indigo-800 hover:bg-indigo-100"
                        >
                          {label} ×
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            ) : form.categoryId ? (
              <p className="mt-2 text-[11px] text-amber-800">
                Loading subcategory tabs…
              </p>
            ) : (
              <p className="mt-2 text-[11px] text-gray-500">
                Select a primary category to choose a subcategory.
              </p>
            )}
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="mb-0.5 block text-xs font-medium text-gray-700">
              Short Description
            </label>
            <input
              className={fieldClass}
              value={form.shortDescription}
              onChange={(e) =>
                setForm((s) => ({ ...s, shortDescription: e.target.value }))
              }
              placeholder="Enter short description (1-2 lines)"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="mb-0.5 block text-xs font-medium text-gray-700">
              Long Description
            </label>
            <textarea
              className={fieldClass + " min-h-[56px]"}
              rows={2}
              value={form.longDescription}
              onChange={(e) =>
                setForm((s) => ({ ...s, longDescription: e.target.value }))
              }
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="mb-0.5 block text-xs font-medium text-gray-700">
              Meta title (SEO)
            </label>
            <input
              className={fieldClass}
              value={form.metaTitle}
              onChange={(e) =>
                setForm((s) => ({ ...s, metaTitle: e.target.value }))
              }
              placeholder="Optional page title for storefront / search"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="mb-0.5 block text-xs font-medium text-gray-700">
              Meta description (SEO)
            </label>
            <textarea
              className={fieldClass + " min-h-[48px]"}
              rows={2}
              value={form.metaDescription}
              onChange={(e) =>
                setForm((s) => ({ ...s, metaDescription: e.target.value }))
              }
              placeholder="Optional meta description"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label className="mb-0.5 block text-xs font-medium text-gray-700">
              Tags
            </label>
            <input
              className={fieldClass}
              value={form.metaTagsStr}
              onChange={(e) =>
                setForm((s) => ({ ...s, metaTagsStr: e.target.value }))
              }
              placeholder="Comma or semicolon separated (e.g. cotton, summer, kurta)"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 rounded-lg border border-violet-100 bg-violet-50/50 p-2">
            <p className="mb-1 text-xs font-semibold text-violet-900">
              {"Listing template — descriptions & SEO"}
            </p>
            <p className="mb-2 text-[11px] text-violet-800/90">
              Create and edit saved snippets in the sidebar under{" "}
              <span className="font-medium">Listing templates</span> (short/long copy, meta title/description/tags,
              care — same pattern as size chart templates).
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1">
                <label className="mb-0.5 block text-[11px] font-medium text-gray-700">
                  Use saved template
                </label>
                <select
                  className={fieldClass}
                  value={selectedDescListingTemplateId}
                  onChange={(e) => setSelectedDescListingTemplateId(e.target.value)}
                  disabled={listingTemplateLoading}
                >
                  <option value="">
                    {listingTemplateLoading ? "Loading…" : "Select template"}
                  </option>
                  {listingTemplates.map((tpl) => (
                    <option key={tpl._id} value={tpl._id}>
                      {tpl.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={applyListingTemplateDescriptions}
                disabled={!selectedDescListingTemplateId || listingTemplateLoading || loading}
                className="rounded-lg border border-violet-300 bg-violet-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                {"Apply descriptions & SEO"}
              </button>
            </div>
            {listingTemplateError ? (
              <p className="mt-1 text-[11px] text-rose-700">{listingTemplateError}</p>
            ) : null}
          </div>
        </div>
          </>
        ) : null}

        {currentStep === 2 ? (
          <>
        <h2 className="border-l-4 border-emerald-500 pl-2 text-sm font-semibold text-emerald-900">
          Fabric
        </h2>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
          {[
            ["name", "Name", "text"],
            ["gsm", "GSM", "number"],
            ["width", "Width", "text"],
            ["lining", "Lining", "text"],
            ["meter", "Meter", "number"],
            ["costPerMeter", "Cost / meter", "number"],
          ].map(([k, label, type]) => (
            <div key={k}>
              <label className="mb-0.5 block text-xs font-medium text-gray-700">
                {label}
              </label>
              <input
                type={type}
                className={fieldClass}
                value={form.fabric[k]}
                onChange={(e) =>
                  setFabric(
                    k,
                    type === "number" ? e.target.value : e.target.value,
                  )
                }
              />
            </div>
          ))}
        </div>

        <h2 className="border-l-4 border-violet-500 pl-2 text-sm font-semibold text-violet-900">
          Costs
        </h2>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
          {[
            ["trimCost", "Trim"],
            ["stitchingCost", "Stitching"],
            ["finishingCost", "Finishing"],
          ].map(([k, label]) => (
            <div key={k}>
              <label className="mb-0.5 block text-xs font-medium text-gray-700">
                {label}
              </label>
              <input
                type="number"
                className={fieldClass}
                value={form.costs[k]}
                onChange={(e) => setCosts(k, e.target.value)}
              />
            </div>
          ))}
        </div>
          </>
        ) : null}

        {currentStep === 3 ? (
          <>
        <div className="rounded-lg border border-cyan-200 bg-cyan-50/40 p-2">
          <p className="mb-1 text-xs font-semibold text-cyan-900">Listing template — care</p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <label className="mb-0.5 block text-[11px] font-medium text-gray-700">
                Use saved template
              </label>
              <select
                className={fieldClass}
                value={selectedCareListingTemplateId}
                onChange={(e) => setSelectedCareListingTemplateId(e.target.value)}
                disabled={listingTemplateLoading}
              >
                <option value="">
                  {listingTemplateLoading ? "Loading…" : "Select template"}
                </option>
                {listingTemplates.map((tpl) => (
                  <option key={tpl._id} value={tpl._id}>
                    {tpl.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={applyListingTemplateCare}
              disabled={!selectedCareListingTemplateId || listingTemplateLoading || loading}
              className="rounded-lg border border-cyan-400 bg-cyan-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              Apply to care
            </button>
          </div>
        </div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="border-l-4 border-cyan-500 pl-2 text-sm font-semibold text-cyan-900">
            Care
          </h2>
          <button
            type="button"
            onClick={addCareInstruction}
            className="inline-flex items-center gap-1 rounded-lg border border-cyan-200 bg-cyan-50 px-2 py-1 text-xs font-medium text-cyan-900 hover:bg-cyan-100"
          >
            <Plus size={14} /> Instruction
          </button>
        </div>
        <div className="space-y-2 rounded-lg border border-cyan-100 bg-cyan-50/30 p-2">
          <div>
            <label className="mb-0.5 block text-xs font-medium text-gray-700">
              Care description
            </label>
            <textarea
              className={fieldClass + " min-h-[52px]"}
              rows={2}
              value={form.care?.description || ""}
              onChange={(e) => setCareDescription(e.target.value)}
              required
              placeholder="Proper care will help maintain fabric quality and color."
            />
          </div>

          {(form.care?.instructions || []).length === 0 ? (
            <p className="rounded-md bg-white p-2 text-xs text-gray-500">
              Add at least one care instruction.
            </p>
          ) : (
            <div className="space-y-2">
              {(form.care?.instructions || []).map((inst, idx) => (
                <div
                  key={idx}
                  className="rounded-md border border-cyan-100 bg-white p-2"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-cyan-900">
                      Instruction {idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeCareInstruction(idx)}
                      className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs text-rose-800"
                    >
                      <Trash2 size={12} /> Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    <div className="md:col-span-2">
                      <label className="mb-0.5 block text-xs font-medium text-gray-700">
                        Text
                      </label>
                      <input
                        className={fieldClass}
                        value={inst?.text || ""}
                        onChange={(e) =>
                          updateCareInstruction(idx, "text", e.target.value)
                        }
                        required
                        placeholder="Machine wash cold"
                      />
                    </div>

                    <div>
                      <label className="mb-0.5 block text-xs font-medium text-gray-700">
                        Icon reference (optional)
                      </label>
                      <select
                        className={fieldClass}
                        value={
                          CARE_ICON_OPTIONS.some((row) => row.iconKey === (inst?.iconKey || ""))
                            ? inst?.iconKey || ""
                            : ""
                        }
                        onChange={(e) => {
                          const key = e.target.value;
                          const opt = CARE_ICON_OPTIONS.find(
                            (row) => row.iconKey === key,
                          );
                          updateCareInstruction(idx, "iconKey", key);
                          updateCareInstruction(
                            idx,
                            "iconUrl",
                            opt?.iconUrl || inst?.iconUrl || "",
                          );
                          if (key) updateCareInstruction(idx, "iconFile", null);
                        }}
                        required={!inst?.iconFile && !inst?.iconUrl}
                      >
                        <option value="">Select icon</option>
                        {CARE_ICON_OPTIONS.map((opt) => (
                          <option key={opt.iconKey} value={opt.iconKey}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-0.5 block text-xs font-medium text-gray-700">
                        Or upload custom icon (optional)
                      </label>
                      <input
                        type="file"
                        accept={CARE_ICON_ACCEPT}
                        className={fieldClass}
                        required={!inst?.iconKey && !inst?.iconUrl}
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          e.target.value = "";
                          if (!file) return;
                          const result = validateCareIconFile(file);
                          if (!result.ok) {
                            setUploadValidationErrors([result.error]);
                            return;
                          }
                          setUploadValidationErrors([]);
                          updateCareInstruction(idx, "iconFile", file);
                          updateCareInstruction(idx, "iconKey", "");
                          updateCareInstruction(idx, "iconUrl", "");
                        }}
                      />
                      <p className="mt-1 text-[10px] text-stone-500">
                        {CARE_ICON_UPLOAD_HINT}
                      </p>
                    </div>
                  </div>

                  {(inst?.iconFile || inst?.iconUrl) && (
                    <div className="mt-2 flex items-center gap-2 rounded border border-gray-100 bg-gray-50 px-2 py-1.5">
                      <img
                        src={
                          inst?.iconFile
                            ? URL.createObjectURL(inst.iconFile)
                            : inst.iconUrl
                        }
                        alt=""
                        className="h-8 w-8 rounded border border-gray-200 bg-white p-1 object-contain"
                      />
                      <span className="truncate text-xs text-gray-600">
                        {inst?.iconFile?.name ||
                          inst?.iconKey ||
                          "Selected icon"}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
          </>
        ) : null}

        {currentStep === 4 ? (
          <>
        <div className="flex items-center justify-between gap-2">
          <h2 className="border-l-4 border-amber-500 pl-2 text-sm font-semibold text-amber-900">
            Variants & sizes
          </h2>
          <button
            type="button"
            onClick={addVariant}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
          >
            <Plus size={14} /> Variant
          </button>
        </div>

        <div className="space-y-2">
          {form.variants.map((variant, vIdx) => {
            const variantImages = Array.isArray(variant.images)
              ? variant.images
              : [];
            return (
              <div
                key={vIdx}
                className="rounded-lg border border-amber-100 bg-amber-50/30 p-2"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-amber-900">
                    Variant {vIdx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeVariant(vIdx)}
                    className="inline-flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs text-rose-800"
                  >
                    <Trash2 size={12} /> Remove
                  </button>
                </div>
                <div className="mb-2 grid grid-cols-2 gap-2 lg:grid-cols-4">
                  <div>
                    {colorCodeOptions.length > 0 ? (
                      <SearchableCodeSelect
                        label="Color name"
                        required
                        value={variant.color.name}
                        options={colorCodeOptions}
                        loading={codeLoading}
                        placeholder="Select color code"
                        onChange={(val) =>
                          updateVariant(vIdx, (v) => ({
                            ...v,
                            color: { ...v.color, name: val },
                          }))
                        }
                      />
                    ) : (
                      <>
                        <label className="mb-0.5 block text-xs text-gray-600">
                          Color name
                        </label>
                        <input
                          className={fieldClass}
                          value={variant.color.name}
                          onChange={(e) =>
                            updateVariant(vIdx, (v) => ({
                              ...v,
                              color: { ...v.color, name: e.target.value },
                            }))
                          }
                          required
                        />
                      </>
                    )}
                  </div>
                  <div>
                    <label className="mb-0.5 block text-xs text-gray-600">
                      Hex
                    </label>
                    <input
                      className={fieldClass}
                      value={variant.color.hex}
                      onChange={(e) =>
                        updateVariant(vIdx, (v) => ({
                          ...v,
                          color: {
                            ...v.color,
                            hex: e.target.value.toUpperCase(),
                          },
                        }))
                      }
                      required
                    />
                  </div>
                </div>
                <div className="mb-2 rounded-md border border-amber-200/80 bg-white/60 p-2">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1 text-xs font-medium text-gray-700">
                      <Video size={14} className="shrink-0 text-amber-800" aria-hidden />
                      Variant images &amp; video
                    </span>
                    <label className="relative inline-flex cursor-pointer items-center gap-1 overflow-hidden rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900 hover:bg-amber-100">
                      <ImagePlus
                        size={14}
                        className="pointer-events-none shrink-0"
                      />
                      <span className="pointer-events-none">Add more</span>
                      <input
                        type="file"
                        accept={VARIANT_MEDIA_ACCEPT}
                        multiple
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                        onChange={(e) => addVariantImages(vIdx, e)}
                      />
                    </label>
                  </div>
                  <p className="mb-1.5 text-[10px] leading-snug text-stone-500">
                    {VARIANT_MEDIA_UPLOAD_HINT} Order is left → right (saved as
                    #1, #2, …). New uploads are added at the end — use arrows to
                    reorder before saving.
                  </p>
                  {variantImages.length === 0 ? (
                    <p className="text-xs text-gray-500">
                      No media yet — add images or a short product video for this
                      color.
                    </p>
                  ) : (
                    <div className="max-h-96 overflow-y-auto rounded-md border border-amber-100/90 bg-white/90 p-2">
                      <p className="mb-2 text-[10px] font-medium text-amber-900/90">
                        {variantImageCountLabel(variantImages.length)} in
                        display order
                      </p>
                      <ul className="flex flex-wrap gap-2">
                        {variantImages.map((img, imgIdx) => (
                          <li
                            key={previewKeyForImage(img, imgIdx)}
                            className="flex shrink-0 flex-col items-center gap-1"
                          >
                            <div className="relative">
                              <span className="absolute -left-1 -top-1 z-10 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-amber-800 px-1 text-[10px] font-bold text-white shadow">
                                {imgIdx + 1}
                              </span>
                              <VariantMediaPreview image={img} />
                              <button
                                type="button"
                                onClick={() => removeVariantImage(vIdx, imgIdx)}
                                className="absolute -right-1 -top-1 rounded-full bg-rose-600 p-0.5 text-white shadow hover:bg-rose-700"
                                aria-label="Remove media"
                              >
                                <Trash2 size={10} />
                              </button>
                            </div>
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                disabled={imgIdx === 0}
                                onClick={() => moveVariantImage(vIdx, imgIdx, -1)}
                                className="rounded border border-amber-200 bg-white p-0.5 text-amber-900 hover:bg-amber-50 disabled:opacity-30"
                                aria-label="Move earlier"
                                title="Move left"
                              >
                                <ChevronLeft size={14} />
                              </button>
                              <button
                                type="button"
                                disabled={imgIdx === variantImages.length - 1}
                                onClick={() => moveVariantImage(vIdx, imgIdx, 1)}
                                className="rounded border border-amber-200 bg-white p-0.5 text-amber-900 hover:bg-amber-50 disabled:opacity-30"
                                aria-label="Move later"
                                title="Move right"
                              >
                                <ChevronRight size={14} />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-gray-700">
                      Sizes
                    </span>
                    <button
                      type="button"
                      onClick={() => addSize(vIdx)}
                      className="text-xs font-medium text-indigo-700 hover:underline"
                    >
                      + Size
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[520px] text-xs">
                      <thead>
                        <tr className="bg-gray-100 text-left text-gray-700">
                          <th className="p-1.5">Size</th>
                          <th className="p-1.5">SKU</th>
                          <th className="p-1.5">Barcode</th>
                          <th className="p-1.5">Planned</th>
                          <th className="p-1.5">Produced</th>
                          <th className="p-1.5 w-8" />
                        </tr>
                      </thead>
                      <tbody>
                        {variant.sizes.map((sz, sIdx) => (
                          <tr key={sIdx} className="border-t border-gray-200">
                            <td className="p-1">
                              <input
                                className={fieldClass + " py-1"}
                                value={sz.size}
                                onChange={(e) =>
                                  updateVariant(vIdx, (v) => {
                                    const sizes = [...v.sizes];
                                    sizes[sIdx] = {
                                      ...sizes[sIdx],
                                      size: e.target.value.toUpperCase(),
                                    };
                                    return { ...v, sizes };
                                  })
                                }
                                required
                              />
                            </td>
                            <td className="p-1">
                              <input
                                className={fieldClass + " py-1"}
                                value={sz.sku}
                                onChange={(e) =>
                                  updateVariant(vIdx, (v) => {
                                    const sizes = [...v.sizes];
                                    sizes[sIdx] = {
                                      ...sizes[sIdx],
                                      sku: e.target.value,
                                    };
                                    return { ...v, sizes };
                                  })
                                }
                              />
                            </td>
                            <td className="p-1">
                              <input
                                className={fieldClass + " py-1"}
                                value={sz.barcode || ""}
                                onChange={(e) =>
                                  updateVariant(vIdx, (v) => {
                                    const sizes = [...v.sizes];
                                    sizes[sIdx] = {
                                      ...sizes[sIdx],
                                      barcode: e.target.value,
                                    };
                                    return { ...v, sizes };
                                  })
                                }
                              />
                            </td>
                            <td className="p-1">
                              <input
                                type="number"
                                className={fieldClass + " py-1"}
                                value={sz.plannedQty}
                                onChange={(e) =>
                                  updateVariant(vIdx, (v) => {
                                    const sizes = [...v.sizes];
                                    sizes[sIdx] = {
                                      ...sizes[sIdx],
                                      plannedQty: e.target.value,
                                    };
                                    return { ...v, sizes };
                                  })
                                }
                              />
                            </td>
                            <td className="p-1">
                              <input
                                type="number"
                                className={fieldClass + " py-1"}
                                value={sz.producedQty}
                                onChange={(e) =>
                                  updateVariant(vIdx, (v) => {
                                    const sizes = [...v.sizes];
                                    sizes[sIdx] = {
                                      ...sizes[sIdx],
                                      producedQty: e.target.value,
                                    };
                                    return { ...v, sizes };
                                  })
                                }
                              />
                            </td>
                            <td className="p-1">
                              <button
                                type="button"
                                onClick={() => removeSize(vIdx, sIdx)}
                                className="rounded p-1 text-rose-600 hover:bg-rose-50"
                                aria-label="Remove size"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
          </>
        ) : null}

        {/* Size Chart */}
        {currentStep === 5 ? (
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/30 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-indigo-900">Size Chart</h2>
            <div className="flex items-center gap-1.5 text-[11px]">
              <span
                className={`rounded-full px-2 py-0.5 font-semibold ${
                  chartStatus.inValid
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                IN: {sizeChartBadge(chartStatus.inSummary)}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 font-semibold ${
                  chartStatus.cmValid
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                CM: {sizeChartBadge(chartStatus.cmSummary)}
              </span>
            </div>
          </div>
          {!chartStatus.anyValid ? (
            <p className="mt-1 text-xs text-amber-800">
              Add a size chart in IN or CM — <strong>either</strong> upload a size chart
              image (Option A) <strong>or</strong> enter the sizes manually (Option B).
              Both are fine too. Any size row you start must have every column filled.
            </p>
          ) : null}

          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="mb-0.5 block text-xs font-medium text-gray-700">
                Units
              </label>
              <input
                className={fieldClass + " bg-gray-50 text-gray-700"}
                value="Both (in & cm)"
                readOnly
              />
            </div>
            <div>
              <label className="mb-0.5 block text-xs font-medium text-gray-700">
                Garment type ({form.gender})
              </label>
              <select
                className={fieldClass}
                value={sizeChartCategory}
                onChange={(e) => setSizeChartCategory(e.target.value)}
              >
                <option value="upper">Upper</option>
                <option value="lower">Lower</option>
                <option value="upper_lower">Upper + lower</option>
              </select>
            </div>
            <div className="flex items-end justify-end">
              <button
                type="button"
                onClick={applySizeChartPreset}
                className="rounded-lg border border-indigo-300 bg-white px-3 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-50"
              >
                Apply preset (fills in + cm tables)
              </button>
            </div>
          </div>

          <div className="mt-2 rounded-lg border border-indigo-200 bg-white p-2">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
              <div>
                <label className="mb-0.5 block text-xs font-medium text-gray-700">
                  Use existing size chart template
                </label>
                <select
                  className={fieldClass}
                  value={selectedSizeChartTemplateId}
                  onChange={(e) => setSelectedSizeChartTemplateId(e.target.value)}
                  disabled={sizeChartTemplateLoading}
                >
                  <option value="">
                    {sizeChartTemplateLoading ? "Loading templates..." : "Select template"}
                  </option>
                  {sizeChartTemplates.map((tpl) => (
                    <option key={tpl._id} value={tpl._id}>
                      {tpl.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={applyExistingSizeChartTemplate}
                  disabled={!selectedSizeChartTemplateId || sizeChartTemplateLoading || loading}
                  className="rounded-lg border border-indigo-300 bg-indigo-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  Apply template
                </button>
              </div>
            </div>
            {sizeChartTemplateError ? (
              <p className="mt-1 text-xs text-rose-700">{sizeChartTemplateError}</p>
            ) : null}
          </div>

          <div className="mt-3 rounded-lg border border-indigo-100 bg-white/90 p-2">
            <p className="mb-2 text-xs font-medium text-gray-700">
              Template preview ({form.gender} -{" "}
              {garmentPresetCategoryLabel(sizeChartCategory)})
            </p>
            <p className="mb-1 text-[11px] font-semibold text-gray-700">
              Inches (in)
            </p>
            <div className="overflow-x-auto rounded-md border border-gray-200 bg-white">
              <table className="w-full min-w-[640px] text-xs">
                <thead>
                  <tr className="bg-gray-100 text-left">
                    <th className="p-2 font-semibold text-gray-700">
                      Measurement
                    </th>
                    {(activePreset.sizes || []).map((sz) => (
                      <th
                        key={sz}
                        className="p-2 text-center font-semibold text-gray-700"
                      >
                        {sz}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(activePreset.headers || []).map((h, rowIdx) => (
                    <tr
                      key={`${h.key}-${rowIdx}`}
                      className="border-t border-gray-100"
                    >
                      <td className="p-2 font-medium text-gray-800">
                        {h.label || h.key}
                      </td>
                      {(activePreset.sizes || []).map((sz, colIdx) => {
                        const values = activePreset.sampleValues?.[h.key] || [];
                        const cell = values[colIdx] ?? "—";
                        return (
                          <td
                            key={`${h.key}-${sz}-${colIdx}`}
                            className="p-2 text-center text-gray-700"
                          >
                            {cell}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="mt-3 mb-1 text-[11px] font-semibold text-gray-700">
              Centimeters (cm)
            </p>
            <div className="overflow-x-auto rounded-md border border-gray-200 bg-white">
              <table className="w-full min-w-[640px] text-xs">
                <thead>
                  <tr className="bg-gray-100 text-left">
                    <th className="p-2 font-semibold text-gray-700">
                      Measurement
                    </th>
                    {(activePreset.sizes || []).map((sz) => (
                      <th
                        key={`cm-${sz}`}
                        className="p-2 text-center font-semibold text-gray-700"
                      >
                        {sz}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(activePreset.headers || []).map((h, rowIdx) => (
                    <tr
                      key={`cm-${h.key}-${rowIdx}`}
                      className="border-t border-gray-100"
                    >
                      <td className="p-2 font-medium text-gray-800">
                        {String(h.label || h.key || "")
                          .replace("(in/cm)", "(cm)")
                          .replace("(in)", "(cm)")}
                      </td>
                      {(activePreset.sizes || []).map((sz, colIdx) => {
                        const values = activePreset.sampleValues?.[h.key] || [];
                        const cell = values[colIdx] ?? "";
                        const cmCell = cell ? inchesToCmText(cell) : "—";
                        return (
                          <td
                            key={`cm-${h.key}-${sz}-${colIdx}`}
                            className="p-2 text-center text-gray-700"
                          >
                            {cmCell}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {["in", "cm"].map((side) => {
            const chart = form.sizeCharts[side];
            const sideTitle =
              side === "in" ? "Inches (in)" : "Centimeters (cm)";
            const labelPh =
              side === "in"
                ? "Label (e.g. Chest (in))"
                : "Label (e.g. Chest (cm))";
            return (
              <div
                key={side}
                className="mt-4 rounded-lg border border-indigo-200/80 bg-white/70 p-3 shadow-sm"
              >
                <h3 className="mb-2 text-sm font-semibold text-indigo-950">
                  {sideTitle}
                </h3>

                <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-2">
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-gray-700">
                      Option A — Size chart image{" "}
                      <span className="font-normal text-gray-500">(shown on the website)</span>
                    </h4>
                    <label className="cursor-pointer inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100">
                      + Add
                      <input
                        type="file"
                        accept={MEASURE_IMAGE_ACCEPT}
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          addSizeChartImages(side, e.target.files);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  </div>
                  <p className="mb-2 text-[10px] text-stone-500">
                    {MEASURE_IMAGE_UPLOAD_HINT}
                  </p>
                  {chart.measureImages.length === 0 ? (
                    <p className="text-xs text-gray-500 italic bg-gray-50 rounded-lg p-3">
                      No images for this unit
                    </p>
                  ) : (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                      {chart.measureImages.map((img, idx) => (
                        <div key={idx} className="relative group">
                          <img
                            src={
                              isLocalPickedFile(img)
                                ? URL.createObjectURL(img)
                                : typeof img === "string"
                                  ? img
                                  : img?.url || ""
                            }
                            alt=""
                            className="aspect-square object-cover rounded-xl border border-gray-200 shadow-sm"
                          />
                          <button
                            type="button"
                            onClick={() => removeSizeChartImage(side, idx)}
                            className="absolute top-2 right-2 bg-rose-600 text-white text-xs w-7 h-7 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition shadow-lg"
                            aria-label="Remove measurement image"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-3 rounded-lg border border-indigo-100 bg-white/60 p-2">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs font-semibold text-gray-700">
                      Option B — Enter sizes manually{" "}
                      <span className="font-normal text-gray-500">(optional if you upload an image)</span>
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => addSizeChartHeader(side)}
                        className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        + Header
                      </button>
                      <button
                        type="button"
                        onClick={() => addSizeChartRow(side)}
                        className="rounded-lg border border-indigo-300 bg-white px-3 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-50"
                      >
                        + Row
                      </button>
                    </div>
                  </div>
                  {chart.headers.length === 0 ? (
                    <p className="text-xs text-gray-500 italic bg-gray-50 rounded-lg p-3">
                      No headers for this table yet
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {chart.headers.map((header, idx) => (
                        <div
                          key={idx}
                          className="flex flex-col sm:flex-row gap-2 items-stretch bg-white/80 border border-gray-200 rounded-lg p-2"
                        >
                          <input
                            className={fieldClass}
                            value={header.key}
                            placeholder="Key (e.g. chest, length)"
                            onChange={(e) =>
                              updateSizeChartHeader(
                                side,
                                idx,
                                "key",
                                e.target.value,
                              )
                            }
                          />
                          <input
                            className={fieldClass}
                            value={header.label}
                            placeholder={labelPh}
                            onChange={(e) =>
                              updateSizeChartHeader(
                                side,
                                idx,
                                "label",
                                e.target.value,
                              )
                            }
                          />
                          <button
                            type="button"
                            onClick={() => removeSizeChartHeader(side, idx)}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {chart.rows.length === 0 ? (
                    <p className="mt-2 text-xs text-gray-500 italic bg-gray-50 rounded-lg p-3">
                      No size rows for this table yet
                    </p>
                  ) : (
                    <div className="mt-2 space-y-2">
                      {chart.rows.map((row, rowIndex) => (
                        <div
                          key={rowIndex}
                          className="border border-gray-200 rounded-lg bg-white/80 p-2 space-y-2"
                        >
                          <div className="flex flex-col sm:flex-row gap-2 items-stretch">
                            <input
                              className={fieldClass}
                              value={row.size}
                              placeholder="Size (e.g. S, M, L)"
                              onChange={(e) =>
                                updateSizeChartRow(
                                  side,
                                  rowIndex,
                                  "size",
                                  e.target.value,
                                )
                              }
                            />
                            <button
                              type="button"
                              onClick={() => removeSizeChartRow(side, rowIndex)}
                              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                            >
                              Remove
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {(chart.headers || []).map((h) => (
                              <input
                                key={h.key}
                                type="number"
                                step="any"
                                className={fieldClass}
                                value={row.measurements?.[h.key] ?? ""}
                                placeholder={h.label || h.key}
                                onChange={(e) =>
                                  updateSizeChartRow(
                                    side,
                                    rowIndex,
                                    h.key,
                                    e.target.value,
                                  )
                                }
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentStep((s) => Math.max(1, s - 1))}
            disabled={currentStep === 1 || loading}
            className="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Back
          </button>
          {currentStep < steps.length ? (
            <button
              type="button"
              onClick={goNextStep}
              disabled={loading}
              className="rounded-full border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-800 hover:bg-indigo-100 disabled:opacity-50"
            >
              Next
            </button>
          ) : null}
          {isEdit || currentStep === steps.length ? (
            <button
              type="button"
              onClick={handleSave}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {loading ? "Saving…" : "Save"}
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
};

export default DesignerInventoryForm;
