const whole = (n) => Math.round(n).toLocaleString("en-IN");

/** Large rupee amounts are read in lakh and crore. */
function rupees(n) {
  const size = Math.abs(n);
  if (size >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (size >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
  return `₹${whole(n)}`;
}

/** `kind`: money, fullMoney, percent, number, decimal, days, minutes, times, stars. */
export function show(value, kind = "number") {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  switch (kind) {
    case "money": return rupees(value);
    case "fullMoney": return `₹${whole(value)}`;
    case "percent": return `${value.toFixed(1)}%`;
    case "decimal": return value.toFixed(1);
    case "days": return `${value.toFixed(1)} days`;
    case "minutes": return `${value.toFixed(1)} min`;
    case "times": return `${value.toFixed(2)}×`;
    case "stars": return `${value.toFixed(1)} / 5`;
    default: return whole(value);
  }
}

/** Short form for the side of a chart. */
export function showShort(value, kind) {
  if (kind === "money" || kind === "fullMoney" || kind === "number") {
    const size = Math.abs(value);
    const sign = kind === "number" ? "" : "₹";
    if (size >= 1e7) return `${sign}${+(value / 1e7).toFixed(1)}Cr`;
    if (size >= 1e5) return `${sign}${+(value / 1e5).toFixed(1)}L`;
    if (size >= 1e4) return `${sign}${+(value / 1e3).toFixed(1)}K`;
    return `${sign}${+value.toFixed(1)}`;
  }
  return `${+value.toFixed(1)}${kind === "percent" ? "%" : ""}`;
}

const DATE = { timeZone: "UTC", day: "numeric", month: "short" };
const asDate = (day) => new Date(`${day}T00:00:00Z`);
export const showDay = (day, withYear = false) => asDate(day).toLocaleDateString("en-IN", withYear ? { ...DATE, year: "numeric" } : DATE);
export const showWeekday = (day) => asDate(day).toLocaleDateString("en-IN", { ...DATE, weekday: "short", year: "numeric" });
export const showMonth = (day) => asDate(day).toLocaleDateString("en-IN", { timeZone: "UTC", month: "short", year: "numeric" });
export function showRange({ from, to }) {
  if (from === to) return showDay(from, true);
  return `${showDay(from, from.slice(0, 4) !== to.slice(0, 4))} – ${showDay(to, true)}`;
}

/** Up or down against before, in percent; percentages themselves move in points. */
export function difference(now, before, kind) {
  if (now === null || now === undefined || before === null || before === undefined) return null;
  if (kind === "percent") return { value: now - before, text: `${Math.abs(now - before).toFixed(1)} pts` };
  if (!before) return null;
  const value = (100 * (now - before)) / Math.abs(before);
  const size = Math.abs(value);
  return { value, text: size >= 1000 ? `${(size / 100).toFixed(0)}×` : `${size.toFixed(size < 10 ? 1 : 0)}%` };
}

function cell(value) {
  const plain = typeof value === "number" ? Math.round(value * 100) / 100 : value;
  const text = plain === null || plain === undefined ? "" : String(plain);
  // A leading = + - @ would run as a formula in Excel.
  const safe = /^[=+@\t]|^-(?![\d.])/.test(text) ? `'${text}` : text;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Saves rows as a file Excel opens. `columns`: [{ label, read(row) }]. */
export function saveCsv(name, columns, rows) {
  const lines = [columns.map((c) => cell(c.label)), ...rows.map((row) => columns.map((c) => cell(c.read(row))))];
  const url = URL.createObjectURL(new Blob([`\uFEFF${lines.map((l) => l.join(",")).join("\r\n")}`], { type: "text/csv;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: `${name}.csv` });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

export const CHANNEL_NAMES = { website: "Website", android: "Android app", ios: "iPhone app" };
