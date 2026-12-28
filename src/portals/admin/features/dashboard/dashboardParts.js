import {
  AlarmClock, ArrowLeftRight, Banknote, FolderKanban, Flag, HandCoins, Headphones, Mail, PackageOpen, RefreshCw, RotateCcw, Shirt, TriangleAlert, Wallet, Wrench, CircleX, Boxes,
} from "lucide-react";

/** Everything that needs someone's yes. `list`: the page with all of them, `record`: one of them. */
export const APPROVALS = {
  returns: { label: "Returns", icon: RotateCcw, section: "returns", list: "return-orders?view=item&status=RETURN_REQUESTED", record: (r) => `return-orders?open=${r.title}` },
  exchanges: { label: "Exchanges", icon: ArrowLeftRight, section: "returns", list: "exchange-orders?view=item&status=EXCHANGE_REQUESTED", record: (r) => `exchange-orders?open=${r.title}` },
  refunds: { label: "Refunds", icon: HandCoins, section: "returns", list: "orders/refunds?status=REQUESTED", record: (r) => `orders/refunds?status=REQUESTED&orderId=${encodeURIComponent(r.orderId)}&id=${r.id}` },
  payouts: { label: "Earnings payouts", icon: Banknote, section: "earnings", list: "earnings/payouts", record: (r) => `earnings/payouts?id=${r.id}` },
  wallet: { label: "Wallet balance changes", icon: Wallet, section: "money", list: "money-features/changes?status=REQUESTED", record: (r) => `money-features/changes?status=REQUESTED&id=${r.id}` },
  designs: { label: "Designer products", icon: Shirt, section: "designers", list: "designer/inventory?status=submitted", record: (r) => `designer/inventory?status=submitted&search=${encodeURIComponent(r.code)}` },
  catalogue: { label: "Designer changes to live products", icon: RefreshCw, section: "designers", list: "designer/inventory?sync=pending", record: (r) => `designer/inventory?sync=pending&search=${encodeURIComponent(r.code)}` },
  projects: { label: "Community projects", icon: FolderKanban, section: "community", list: "community/projects", record: (r) => `community/projects?id=${r.id}` },
  reports: { label: "Community reports", icon: Flag, section: "community", list: "community/reports", record: (r) => `community/reports?id=${r.id}` },
};

/** Work that waits for hands. */
export const WORK = {
  pack: { label: "Items to pack", icon: PackageOpen, section: "orders", to: "orders?view=item&show=pack" },
  stale: { label: "Items not started in time", icon: AlarmClock, section: "orders", to: "orders/stale" },
  refundManual: { label: "Refunds to finish by hand", icon: Wrench, section: "returns", to: "orders/refunds?status=NEEDS_MANUAL" },
  refundFailed: { label: "Failed refunds", icon: CircleX, section: "returns", to: "orders/refunds?status=FAILED" },
  chats: { label: "Chats waiting for an agent", icon: Headphones, section: "support", to: "support-tickets?tab=queue" },
  late: { label: "Late support replies", icon: TriangleAlert, section: "support", to: "support-tickets?late=1" },
  contact: { label: "Contact requests", icon: Mail, section: "support", to: "contact-us?resolved=false" },
  refill: { label: "Products to refill", icon: Boxes, section: "stock", to: "analytics/stock" },
};

export const SHOP = [
  ["items", "Items", "items"], ["categories", "Categories", "inventory/categories"], ["subcategories", "Subcategories", "subcategoriess"],
  ["coupons", "Coupons", "coupons"], ["orders", "Orders", "orders"], ["customers", "Customers", "users/real"],
];

const HOUR = 3_600_000;
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** "3 days", "5 hours": how long something has been waiting. */
export function waited(since) {
  const hours = (Date.now() - new Date(since).getTime()) / HOUR;
  if (hours < 1) return plural(Math.max(1, Math.round(hours * 60)), "minute");
  if (hours < 48) return plural(Math.floor(hours), "hour");
  return plural(Math.floor(hours / 24), "day");
}
export const isLong = (since) => Date.now() - new Date(since).getTime() > 72 * HOUR;
