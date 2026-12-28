export function formatDeliveredDate(dateVal) {
  if (!dateVal) return "—";
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "—";
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const isYesterday =
    new Date(now.getTime() - 86400000).toDateString() === d.toDateString();
  if (isToday) return "Today";
  if (isYesterday) return "Yesterday";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: d.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

const EXCHANGE_ITEM_STATUSES = [
  "EXCHANGE_PICKUP_SCHEDULED",
  "EXCHANGE_PICKED",
  "EXCHANGE_RECEIVED",
  "EXCHANGE_PROCESSING",
  "EXCHANGE_SHIPPED",
  "EXCHANGE_DELIVERED",
  "EXCHANGE_COMPLETED",
];

export function isExchangeAssignment(assignment) {
  const items = assignment?.items ?? [];
  return items.some(
    (it) => it?.status && EXCHANGE_ITEM_STATUSES.includes(String(it.status).toUpperCase())
  );
}

export function buildDeliveryAddress(address) {
  if (!address) return "";
  const parts = [
    address.fullAddress || address.addressLine,
    address.city,
    address.state,
    address.pincode ? String(address.pincode).trim() : null,
  ].filter(Boolean);
  return parts.join(", ");
}

/** True if this exchange is for pickup (collect item from customer); false if for delivery (deliver replacement) */
export function isExchangePickup(assignment) {
  const items = assignment?.items ?? [];
  const pickupStatuses = ["EXCHANGE_PICKUP_SCHEDULED", "EXCHANGE_PICKED", "EXCHANGE_RECEIVED", "EXCHANGE_PROCESSING"];
  return items.some(
    (it) => it?.status && pickupStatuses.includes(String(it.status).toUpperCase())
  );
}
