/**
 * Display helpers for designer inventory API rows (`productType` = name, `productTypeCode` = CATEGORY code).
 */

/** Compact line for tables / dashboard: "Name [CODE] / Fit" */
export function formatProductTypeAndFit(row) {
  const name = row?.productType || "—";
  const code = row?.productTypeCode;
  const fit = row?.fitType || "—";
  const productPart = code ? `${name} [${code}]` : name;
  return `${productPart} / ${fit}`;
}

/** Detail / modal line with parentheses for code: "Name (CODE) / Fit" */
export function formatProductTypeAndFitDetail(row) {
  const name = row?.productType || "—";
  const code = row?.productTypeCode;
  const fit = row?.fitType || "—";
  const productPart = code ? `${name} (${code})` : name;
  return `${productPart} / ${fit}`;
}

/** The steps a design goes through, in order, with the colour of each. */
export const DESIGN_STATUSES = [
  { key: "draft", label: "Draft", tone: "warning", bar: "bg-warning-600" },
  { key: "submitted", label: "Submitted", tone: "info", bar: "bg-info-600" },
  { key: "approved", label: "Approved", tone: "success", bar: "bg-success-600" },
  { key: "rejected", label: "Rejected", tone: "danger", bar: "bg-danger-600" },
  { key: "archived", label: "Archived", tone: "neutral", bar: "bg-subtle" },
];
