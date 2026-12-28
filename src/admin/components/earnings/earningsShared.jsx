import { communityPageMeta } from "../community/communityShared";

export { StatCard, fieldClass, tableScrollShell } from "../moneyFeatures/moneyFeaturesShared";
export { btnOutline, btnPrimary, thClass, tableHeadClass } from "../Section/sectionShared";
export { apiMessage, communityRowId, extractCommunityRecord, fmtDate, fmtInr, shortId } from "../community/communityShared";

export const ROLE_LABELS = { creator: "Creator", designer: "Designer" };
export const COMMISSION_LABELS = {
  pending_return_window: "In return window",
  available: "Available",
  paid_out: "Paid out",
  cancelled: "Cancelled",
};
export const PAYOUT_LABELS = {
  requested: "Waiting to be paid",
  processing: "Processing",
  paid: "Paid",
  rejected: "Rejected",
};

/** Earnings lists come with `total` and `limit` but no page count. */
export function earningsPage(res) {
  const meta = communityPageMeta(res);
  const limit = Number((res?.data ?? res)?.limit) || 20;
  return { ...meta, totalPages: Math.max(Math.ceil(meta.total / limit), 1) };
}
