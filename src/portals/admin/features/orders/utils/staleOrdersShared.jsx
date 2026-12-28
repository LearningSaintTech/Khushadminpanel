import { formatOrderDate as formatStaleDate } from "../../../../../shared/lib/formatDate";

/** Shared stale-order list config (used by StaleOrdersPage). */

export const STALE_COLUMNS_STORAGE_KEY = "khush_admin_stale_order_visible_columns";

function staleVariantLabel(variant) {
  const v = variant || {};
  const parts = [v.size, v.color].filter(Boolean);
  return parts.length ? parts.join(" / ") : "—";
}

export const STALE_ORDER_TABLE_COLUMNS = [
  {
    key: "orderId",
    label: "Order ID",
    defaultVisible: true,
    alwaysVisible: true,
    headerClass: "",
    cellClass: "font-medium whitespace-nowrap text-stone-900 tabular-nums",
    render: (row) => row.orderId || "—",
  },
  {
    key: "orderStatus",
    label: "Order status",
    defaultVisible: false,
    headerClass: "",
    cellClass: "text-stone-600",
    render: (row) => row.orderStatus || "—",
  },
  {
    key: "confirmedAt",
    label: "Confirmed at",
    defaultVisible: true,
    headerClass: "",
    cellClass: "text-stone-600 whitespace-nowrap text-[12px]",
    render: (row) => formatStaleDate(row.confirmedAt || row.staleSince),
  },
  {
    key: "orderCreatedAt",
    label: "Order placed",
    defaultVisible: false,
    headerClass: "",
    cellClass: "text-stone-600 whitespace-nowrap text-[12px]",
    render: (row) => formatStaleDate(row.orderCreatedAt),
  },
  {
    key: "hoursStale",
    label: "Hours stale",
    defaultVisible: true,
    headerClass: "",
    cellClass: "font-semibold tabular-nums text-warning",
    render: (row) => (row.hoursStale != null ? Math.floor(row.hoursStale) : "—"),
  },
  {
    key: "sku",
    label: "SKU",
    defaultVisible: true,
    headerClass: "",
    cellClass: "max-w-[120px] truncate text-stone-700",
    render: (row) => row.sku || "—",
  },
  {
    key: "variant",
    label: "Size / color",
    defaultVisible: false,
    headerClass: "",
    cellClass: "text-stone-700",
    render: (row) => staleVariantLabel(row.variant),
  },
  {
    key: "quantity",
    label: "Qty",
    defaultVisible: false,
    headerClass: "",
    cellClass: "tabular-nums text-stone-700",
    render: (row) => (row.quantity != null ? String(row.quantity) : "—"),
  },
  {
    key: "customerName",
    label: "Customer",
    defaultVisible: true,
    headerClass: "",
    cellClass: "max-w-[140px] truncate text-stone-700",
    render: (row) => row.customerName || "—",
  },
  {
    key: "phone",
    label: "Phone",
    defaultVisible: true,
    headerClass: "",
    cellClass: "tabular-nums text-stone-600",
    render: (row) => row.phone || "—",
  },
  {
    key: "city",
    label: "City",
    defaultVisible: false,
    headerClass: "",
    cellClass: "text-stone-700",
    render: (row) => row.city || "—",
  },
  {
    key: "deliveryType",
    label: "Delivery",
    defaultVisible: true,
    headerClass: "",
    cellClass: "text-stone-600",
    render: (row) => row.deliveryType || "—",
  },
  {
    key: "finalPayable",
    label: "Order amount",
    defaultVisible: false,
    headerClass: "",
    cellClass: "tabular-nums font-medium text-stone-800",
    render: (row) =>
      row.finalPayable != null && row.finalPayable !== ""
        ? `₹${row.finalPayable}`
        : "—",
  },
  {
    key: "paymentMode",
    label: "Payment mode",
    defaultVisible: false,
    headerClass: "",
    cellClass: "text-stone-600",
    render: (row) => row.paymentMode || "—",
  },
  {
    key: "paymentStatus",
    label: "Payment status",
    defaultVisible: false,
    headerClass: "",
    cellClass: "text-stone-600",
    render: (row) => row.paymentStatus || "—",
  },
  {
    key: "image",
    label: "Image",
    defaultVisible: true,
    headerClass: "",
    cellClass: "text-center",
    render: (row) => {
      const url = row.variant?.imageUrl;
      if (!url) return <span className="text-[12px] text-stone-400">—</span>;
      return (
        <img
          src={url}
          alt=""
          className="mx-auto h-8 w-8 rounded border border-border object-cover"
          loading="lazy"
        />
      );
    },
  },
  {
    key: "variantSku",
    label: "Variant SKU",
    defaultVisible: false,
    headerClass: "",
    cellClass: "max-w-[120px] truncate font-mono text-[12px] text-stone-700",
    render: (row) => row.variant?.sku || "—",
  },
  {
    key: "size",
    label: "Size",
    defaultVisible: false,
    headerClass: "",
    cellClass: "text-stone-700",
    render: (row) => row.variant?.size || "—",
  },
  {
    key: "color",
    label: "Color",
    defaultVisible: false,
    headerClass: "",
    cellClass: "text-stone-700",
    render: (row) => row.variant?.color || "—",
  },
];
