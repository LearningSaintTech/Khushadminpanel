import { BarChart3, RefreshCw, ShoppingBag, Truck } from "lucide-react";
import { getProviderCount, getStatusCount } from "../context/StatusOptionsContext";

/** Shown until the server has sent its own list of couriers. */
const COURIERS = [
  { value: "SHIPROCKET", label: "Shiprocket" },
  { value: "DELHIVERY", label: "Delhivery" },
  { value: "SHADOWFAX", label: "Shadowfax" },
  { value: "SELF_SHIPPING", label: "Self shipping" },
];

/** `ctx` is useOrderAgentStatusOptions(): it carries the number of orders behind each tab. */
export function orderAgentMenu(ctx) {
  const known = ctx.countsLoading || ctx.countsError ? () => undefined : (count) => count ?? undefined;
  // The server counts statuses and couriers by item, so with "By order" they would not match the lists.
  const knownByItem = ctx.countsView === "order" ? () => undefined : known;
  const fromServer = (ctx.shippingProviders || []).filter((c) => c.value && c.value !== "NONE");
  const couriers = fromServer.length ? fromServer : COURIERS;
  return [
    {
      title: "My work",
      modules: [
        {
          id: "orders",
          title: "Orders",
          icon: ShoppingBag,
          section: "orders",
          tabs: [
            { to: "orders", label: "All orders", count: known(ctx.sectionTotals.orders) },
            { to: "order-process", label: "To pack", name: "Orders to pack", keywords: "processing manifest", count: knownByItem(getStatusCount("orders", "PROCESSING", ctx)) },
            { to: "stale-orders", label: "Late", name: "Late orders", keywords: "stale waiting", count: known(ctx.staleCount) },
            { to: "orders?status=CANCELLED", label: "Cancelled", name: "Cancelled orders", count: knownByItem(getStatusCount("orders", "CANCELLED", ctx)) },
          ],
        },
        {
          id: "after-delivery",
          title: "Exchange & return",
          icon: RefreshCw,
          section: "returns",
          tabs: [
            { to: "exchange", label: "Exchange", count: known(ctx.sectionTotals.exchange) },
            { to: "returns", label: "Return", keywords: "refund", count: known(ctx.sectionTotals.returns) },
          ],
        },
        {
          id: "couriers",
          title: "Couriers",
          icon: Truck,
          section: "stock",
          tabs: couriers.map((c) => ({
            to: `orders?provider=${encodeURIComponent(c.value)}`,
            label: c.label,
            keywords: "shipping delivery",
            count: knownByItem(getProviderCount(c.value, ctx)),
          })),
        },
        {
          id: "analytics",
          title: "Status counts",
          icon: BarChart3,
          section: "overview",
          tabs: [{ to: "analytics", label: "Status counts", keywords: "analytics numbers" }],
        },
      ],
    },
  ];
}
