/** Canonical status key for badges, filters, and labels (Shiprocket "OUT FOR DELIVERY" → OUT_FOR_DELIVERY). */
export function normalizeStatusToken(status) {
  const upper = String(status ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "_");
  if (!upper) return "";
  if (upper === "CANCELED") return "CANCELLED";
  return upper;
}
