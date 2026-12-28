/** Older entries stored record ids as raw bytes; turn them back into normal ids. */
export function readableIds(val) {
  if (Array.isArray(val)) return val.map(readableIds);
  if (!val || typeof val !== "object") return val;
  const bytes = val.buffer && Object.keys(val).length === 1 ? Object.values(val.buffer) : null;
  if (bytes?.length === 12 && bytes.every((b) => Number.isInteger(b) && b >= 0 && b < 256)) {
    return bytes.map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  return Object.fromEntries(Object.entries(val).map(([key, value]) => [key, readableIds(value)]));
}

export function prettyJson(val) {
  if (val === undefined) return "—";
  if (val === null) return "null";
  try {
    return JSON.stringify(readableIds(val), null, 2);
  } catch {
    return String(val);
  }
}

/** The plain values of a record as [label, text]; nested data is left out. */
export function simpleFields(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return [];
  return Object.entries(body)
    .filter(([, value]) => value !== "" && ["string", "number", "boolean"].includes(typeof value))
    .map(([key, value]) => {
      const words = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[-_]+/g, " ").trim().toLowerCase();
      return [words.charAt(0).toUpperCase() + words.slice(1), typeof value === "boolean" ? (value ? "Yes" : "No") : String(value)];
    });
}
