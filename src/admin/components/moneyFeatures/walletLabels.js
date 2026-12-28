/** Plain words for the wallet and points entries the server sends as codes. */
export const fmtInr = (n) =>
  `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export const fmtNumber = (n) => Number(n || 0).toLocaleString("en-IN");

export const fmtWhen = (value) => {
  const date = new Date(value || NaN);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
};

/** "₹500 – ₹999", or "₹2,000 and above" when there is no upper limit. */
export const fmtRange = (min, max) =>
  max ? `${fmtInr(min)} – ${fmtInr(max)}` : `${fmtInr(min)} and above`;

export const CASH_SOURCES = {
  RECHARGE: "Recharge",
  ORDER_PAYMENT: "Paid for an order",
  REFUND: "Refund",
  REWARD_REDEEM: "Points turned into cash",
  REFERRAL: "Referral reward",
  REFERRAL_CLAWBACK: "Referral reward taken back",
  GIFT_CARD_REDEEM: "Gift card added",
  GIFT_CARD_PURCHASE: "Gift card bought",
  ORDER_POINTS_CLAWBACK: "Points taken back after a cancelled order",
  ADMIN_ADJUSTMENT: "Changed by staff",
};

export const POINT_TYPES = {
  EARN: "Earned",
  REDEEM: "Used",
  BONUS: "Bonus",
  REVERSAL: "Taken back",
  EXPIRE: "Expired",
};

export const CHANGE_STATUSES = {
  REQUESTED: "Waiting for approval",
  PROCESSING: "Being changed",
  COMPLETED: "Done",
  REJECTED: "Rejected",
};

/** Said after someone asks for a wallet change. */
export const SENT_FOR_APPROVAL = "Sent for approval. The balance changes when a second person approves it.";

export function cashLabel(source, type) {
  if (source === "ADMIN_ADJUSTMENT") return type === "DEBIT" ? "Removed by staff" : "Added by staff";
  return CASH_SOURCES[source] || source || "—";
}

export function pointsLabel(type, source) {
  if (source === "ADMIN") return isPointsIn(type) ? "Added by staff" : "Removed by staff";
  if (type === "EARN") return source === "ORDER" ? "Earned on an order" : "Earned";
  if (type === "REDEEM") return source === "SYSTEM" ? "Turned into cash" : "Used";
  if (type === "REVERSAL") return "Taken back after a cancelled order";
  return POINT_TYPES[type] || type || "—";
}

export const isPointsIn = (type) => type === "EARN" || type === "BONUS";

/** Only finished entries changed the balance; the others say so. */
export const statusNote = (status) =>
  status === "PENDING" ? "Not paid yet" : status === "FAILED" ? "Failed" : "";
