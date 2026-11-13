import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { dataArchiveApi } from "../../apis/DataArchiveapi";
import {
  alertDanger,
  btnOutline,
  btnPrimary,
  inputClass,
  pageToolbar,
  tableHeadClass,
  tableScrollShell,
  thClass,
} from "../audit/auditShared";

const DAYS_PAGE_SIZE = 31;
const RECORD_LIMITS = [50, 100, 200];

/** Columns shown per archived collection; the full record opens on click. */
const COLUMNS = {
  analyticsevents: [
    { key: "timestamp", label: "Time", date: true },
    { key: "eventType", label: "Event" },
    { key: "channel", label: "Channel" },
    { key: "userId", label: "User" },
    { key: "sessionId", label: "Session" },
    { key: "itemId", label: "Item" },
  ],
  auditlogs: [
    { key: "createdAt", label: "Time", date: true },
    { key: "userName", label: "User" },
    { key: "role", label: "Role" },
    { key: "action", label: "Action" },
    { key: "moduleName", label: "Panel", fallback: "moduleKey" },
    { key: "description", label: "Task", fallback: "path" },
    { key: "statusCode", label: "Status" },
  ],
  inappnotifications: [
    { key: "createdAt", label: "Time", date: true },
    { key: "userId", label: "User" },
    { key: "title", label: "Title" },
    { key: "type", label: "Type" },
    { key: "read", label: "Read" },
  ],
};

function formatDateTime(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatDay(day) {
  if (!day) return "—";
  const d = new Date(`${day}T00:00:00Z`);
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}

function formatBytes(n) {
  if (!n) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let v = n;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${v.toFixed(v >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

const fmtNum = (n) => (n == null ? "—" : Number(n).toLocaleString("en-IN"));

/** "30 2 * * *" → "every day at 02:30 IST"; anything else is shown as-is. */
function describeSchedule(cron) {
  const m = /^(\d{1,2})\s+(\d{1,2})\s+\*\s+\*\s+\*$/.exec(String(cron || "").trim());
  if (!m) return `cron ${cron} (IST)`;
  return `every day at ${m[2].padStart(2, "0")}:${m[1].padStart(2, "0")} IST`;
}

function cellValue(row, col) {
  let v = row?.[col.key];
  if ((v == null || v === "") && col.fallback) v = row?.[col.fallback];
  if (v == null || v === "") return "—";
  if (col.date) return formatDateTime(v);
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

function ModeBadge({ settings }) {
  if (!settings) return null;
  const { enabled, dryRun } = settings;
  const [label, cls] = !enabled
    ? ["Archiving off", "bg-stone-100 text-stone-600 border-stone-200"]
    : dryRun
      ? ["Dry run — nothing deleted yet", "bg-amber-50 text-amber-700 border-amber-200"]
      : ["Live — nightly archive on", "bg-emerald-50 text-emerald-700 border-emerald-200"];
  return (
    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${cls}`}>{label}</span>
  );
}

function Pager({ page, totalPages, onPage, loading }) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        className={btnOutline}
        disabled={loading || page <= 1}
        onClick={() => onPage(page - 1)}
        aria-label="Previous page"
      >
        <ChevronLeft className="h-3.5 w-3.5" />
      </button>
      <span className="px-1 text-[11px] tabular-nums text-stone-600">
        {page} / {Math.max(1, totalPages)}
      </span>
      <button
        type="button"
        className={btnOutline}
        disabled={loading || page >= totalPages}
        onClick={() => onPage(page + 1)}
        aria-label="Next page"
      >
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

const MAX_RANGE_DAYS = 92;

function shiftDay(day, delta) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/** Search one archived collection across many days at once. */
function RangeSearch({ collection, current, columns, includeDryRun, onOpen }) {
  const lastDay = current?.archived?.lastDay || current?.dryRun?.lastDay || new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(() => shiftDay(lastDay, -(MAX_RANGE_DAYS - 1)));
  const [to, setTo] = useState(lastDay);
  const [q, setQ] = useState("");
  const [applied, setApplied] = useState(null);
  const [limit, setLimit] = useState(50);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setApplied(null);
    setResult(null);
    setError("");
  }, [collection]);

  const run = useCallback(
    async (params, pageNum = 1) => {
      setLoading(true);
      setError("");
      try {
        const data = await dataArchiveApi.search({
          collection,
          ...params,
          page: pageNum,
          limit,
          ...(includeDryRun ? { includeDryRun: true } : {}),
        });
        setResult(data);
      } catch (e) {
        setError(e?.message || "Search failed");
        setResult(null);
      } finally {
        setLoading(false);
      }
    },
    [collection, limit, includeDryRun]
  );

  useEffect(() => {
    if (applied) run(applied, 1);
  }, [applied, run]);

  const submit = (e) => {
    e.preventDefault();
    const text = q.trim();
    if (text.length < 3) return setError("Enter at least 3 characters to search.");
    if (!from || !to) return setError("Pick both dates.");
    if (from > to) return setError("From must be on or before To.");
    const span = Math.round((new Date(`${to}T00:00:00Z`) - new Date(`${from}T00:00:00Z`)) / 86400000) + 1;
    if (span > MAX_RANGE_DAYS) return setError(`Search up to ${MAX_RANGE_DAYS} days at a time.`);
    setApplied({ from, to, q: text });
  };

  const page = result?.pagination?.page || 1;
  const totalPages = result?.pagination?.totalPages || 1;

  return (
    <section className="min-w-0">
      <form className="mb-2 flex flex-wrap items-center gap-1.5" onSubmit={submit}>
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={`${inputClass} w-[130px]`} aria-label="From day" title="From" />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={`${inputClass} w-[130px]`} aria-label="To day" title="To" />
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-stone-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="User id, name, phone, order id, event…"
            className="w-full rounded-lg border border-border bg-white py-1.5 pl-7 pr-2 text-[11px] outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            aria-label="Search text"
          />
        </div>
        <select value={limit} onChange={(e) => setLimit(parseInt(e.target.value, 10) || 50)} className={`${inputClass} w-[100px]`} aria-label="Per page">
          {RECORD_LIMITS.map((n) => (
            <option key={n} value={n}>
              {n} / page
            </option>
          ))}
        </select>
        <button type="submit" className={btnPrimary} disabled={loading}>
          {loading ? <Loader2 className="mr-1 inline h-3 w-3 animate-spin" /> : null}
          Search
        </button>
      </form>
      <p className="mb-2 text-[10px] text-stone-500">
        Searches every archived {current?.label?.toLowerCase() || "record"} between the two dates (up to {MAX_RANGE_DAYS} days), newest first. Shows up to 1,000 matches.
      </p>

      {error ? <div className={`${alertDanger} mb-2`}>{error}</div> : null}
      {result?.truncated ? (
        <div className="mb-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
          More than {fmtNum(result.maxMatches)} records match — showing the newest {fmtNum(result.maxMatches)}. Narrow the dates or the search text.
        </div>
      ) : null}

      <div className={tableScrollShell}>
        <table className="min-w-[860px] w-full text-[11px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Day</th>
              {columns.map((c) => (
                <th key={c.key} className={thClass}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading && !result ? (
              <tr>
                <td colSpan={columns.length + 1} className="py-10 text-center text-stone-500">
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
                    Searching cold storage…
                  </span>
                </td>
              </tr>
            ) : !applied ? (
              <tr>
                <td colSpan={columns.length + 1} className="py-10 text-center text-stone-500">
                  Enter dates and search text, then press Search.
                </td>
              </tr>
            ) : !result?.data?.length ? (
              <tr>
                <td colSpan={columns.length + 1} className="py-10 text-center text-stone-500">
                  No archived records match.
                </td>
              </tr>
            ) : (
              result.data.map(({ day, record }) => (
                <tr
                  key={`${day}-${record._id}`}
                  tabIndex={0}
                  role="button"
                  onClick={() => onOpen(record)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") onOpen(record);
                  }}
                  className="cursor-pointer hover:bg-canvas-muted/50"
                >
                  <td className="whitespace-nowrap px-2 py-1.5 font-medium">{formatDay(day)}</td>
                  {columns.map((c) => (
                    <td key={c.key} className="max-w-[240px] truncate px-2 py-1.5 text-stone-700" title={cellValue(record, c)}>
                      {cellValue(record, c)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {result ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-stone-500">
            {fmtNum(result.pagination.total)} match{result.pagination.total === 1 ? "" : "es"} · searched {fmtNum(result.scannedRecords)} records across {fmtNum(result.scannedDays)} archived day{result.scannedDays === 1 ? "" : "s"}
          </p>
          <Pager page={page} totalPages={totalPages} loading={loading} onPage={(p) => run(applied, p)} />
        </div>
      ) : null}
    </section>
  );
}

export default function DataArchivePage() {
  const [mode, setMode] = useState("browse");
  const [overview, setOverview] = useState(null);
  const [overviewError, setOverviewError] = useState("");
  const [collection, setCollection] = useState("");
  const [includeDryRun, setIncludeDryRun] = useState(false);

  const [dayFilters, setDayFilters] = useState({ from: "", to: "" });
  const [days, setDays] = useState([]);
  const [daysPage, setDaysPage] = useState(1);
  const [daysTotalPages, setDaysTotalPages] = useState(1);
  const [daysLoading, setDaysLoading] = useState(false);
  const [daysError, setDaysError] = useState("");

  const [selectedDay, setSelectedDay] = useState("");
  const [records, setRecords] = useState([]);
  const [files, setFiles] = useState([]);
  const [recordsPage, setRecordsPage] = useState(1);
  const [recordsLimit, setRecordsLimit] = useState(50);
  const [recordsTotal, setRecordsTotal] = useState(0);
  const [recordsTotalPages, setRecordsTotalPages] = useState(1);
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [recordsError, setRecordsError] = useState("");
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState(null);

  const loadOverview = useCallback(async () => {
    setOverviewError("");
    try {
      const data = await dataArchiveApi.overview();
      setOverview(data);
      setCollection((c) => c || data?.collections?.[0]?.name || "");
      if (data?.settings?.dryRun && data?.settings?.enabled) setIncludeDryRun(true);
    } catch (e) {
      setOverviewError(e?.message || "Failed to load archive overview");
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const loadDays = useCallback(
    async (pageNum = 1) => {
      if (!collection) return;
      setDaysLoading(true);
      setDaysError("");
      try {
        const params = { collection, page: pageNum, limit: DAYS_PAGE_SIZE };
        if (dayFilters.from) params.from = dayFilters.from;
        if (dayFilters.to) params.to = dayFilters.to;
        if (includeDryRun) params.includeDryRun = true;
        const data = await dataArchiveApi.listDays(params);
        setDays(data?.data ?? []);
        setDaysPage(data?.pagination?.page ?? pageNum);
        setDaysTotalPages(data?.pagination?.totalPages || 1);
      } catch (e) {
        setDaysError(e?.message || "Failed to load archived days");
        setDays([]);
      } finally {
        setDaysLoading(false);
      }
    },
    [collection, dayFilters, includeDryRun]
  );

  useEffect(() => {
    setSelectedDay("");
    loadDays(1);
  }, [loadDays]);

  const loadRecords = useCallback(
    async (pageNum = 1) => {
      if (!collection || !selectedDay) return;
      setRecordsLoading(true);
      setRecordsError("");
      try {
        const params = { collection, day: selectedDay, page: pageNum, limit: recordsLimit };
        if (search) params.q = search;
        if (includeDryRun) params.includeDryRun = true;
        const data = await dataArchiveApi.listRecords(params);
        setRecords(data?.data ?? []);
        setFiles(data?.files ?? []);
        setRecordsPage(data?.pagination?.page ?? pageNum);
        setRecordsTotal(data?.pagination?.total ?? 0);
        setRecordsTotalPages(data?.pagination?.totalPages || 1);
      } catch (e) {
        setRecordsError(e?.message || "Failed to load archived records");
        setRecords([]);
      } finally {
        setRecordsLoading(false);
      }
    },
    [collection, selectedDay, recordsLimit, search, includeDryRun]
  );

  useEffect(() => {
    loadRecords(1);
  }, [loadRecords]);

  const current = useMemo(
    () => overview?.collections?.find((c) => c.name === collection) || null,
    [overview, collection]
  );
  const columns = COLUMNS[collection] || [{ key: "_id", label: "ID" }];

  const downloadFile = async (key) => {
    try {
      const blob = await dataArchiveApi.downloadFile(key);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = key.split("/").pop() || "archive.jsonl.gz";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(e?.message || "Download failed");
    }
  };

  const lastRun = overview?.recentRuns?.[0];

  return (
    <div className="text-stone-900">
      <div className={`${pageToolbar} flex-wrap items-center`}>
        <Archive className="h-4 w-4 shrink-0 text-brand-600" aria-hidden />
        <div className="mr-auto min-w-0">
          <h1 className="text-base font-bold tracking-tight sm:text-lg">Data archive</h1>
          <p className="text-[10px] text-stone-500">
            Old records moved from the live database to S3 cold storage. Read-only.
          </p>
        </div>
        <ModeBadge settings={overview?.settings} />
        <button type="button" className={btnOutline} onClick={loadOverview} title="Refresh">
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </div>

      {overviewError ? <div className={`${alertDanger} mb-2`}>{overviewError}</div> : null}

      {!overview && !overviewError ? (
        <div className="py-12 text-center text-[11px] text-stone-500">
          <Loader2 className="mx-auto mb-2 h-4 w-4 animate-spin text-brand-600" />
          Loading…
        </div>
      ) : null}

      {overview ? (
        <>
          <div className="mb-3 grid gap-2 sm:grid-cols-3">
            {overview.collections.map((c) => {
              const active = c.name === collection;
              const arch = includeDryRun && !c.archived.records ? c.dryRun : c.archived;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setCollection(c.name)}
                  className={`rounded-xl border p-3 text-left transition ${
                    active ? "border-brand-500 bg-brand-50/40 ring-2 ring-brand-100" : "border-border bg-white hover:bg-canvas-muted/50"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[12px] font-semibold">{c.label}</span>
                    <span className="text-[10px] text-stone-500">keeps {c.keepDays} days live</span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-stone-500">{c.description}</p>
                  <dl className="mt-2 grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px]">
                    <dt className="text-stone-500">Live in database</dt>
                    <dd className="text-right tabular-nums">{fmtNum(c.liveRecords)}</dd>
                    <dt className="text-stone-500">In archive</dt>
                    <dd className="text-right tabular-nums">{fmtNum(arch.records)}</dd>
                    <dt className="text-stone-500">Archive size</dt>
                    <dd className="text-right tabular-nums">{formatBytes(arch.bytes)}</dd>
                    <dt className="text-stone-500">Archived days</dt>
                    <dd className="text-right tabular-nums">
                      {arch.firstDay ? `${formatDay(arch.firstDay)} – ${formatDay(arch.lastDay)}` : "—"}
                    </dd>
                  </dl>
                </button>
              );
            })}
          </div>

          <p className="mb-2 text-[10px] text-stone-500">
            Runs {describeSchedule(overview.settings.schedule)}.{" "}
            {lastRun
              ? `Last run ${formatDateTime(lastRun.startedAt)} — ${lastRun.status}${lastRun.dryRun ? " (dry run)" : ""}${lastRun.error ? `: ${lastRun.error}` : ""}.`
              : "No runs yet."}
          </p>
        </>
      ) : null}

      {collection ? (
        <div className="mb-2 flex gap-1" role="tablist" aria-label="Archive view">
          {[
            ["browse", "Browse by day"],
            ["search", "Search date range"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={mode === key}
              onClick={() => setMode(key)}
              className={
                mode === key
                  ? "rounded-md bg-brand-600 px-2.5 py-1 text-[11px] font-medium text-white"
                  : "rounded-md border border-border bg-white px-2.5 py-1 text-[11px] font-medium text-stone-600 hover:bg-canvas-muted"
              }
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}

      {collection && mode === "search" ? (
        <RangeSearch
          collection={collection}
          current={current}
          columns={columns}
          includeDryRun={includeDryRun}
          onOpen={setDetail}
        />
      ) : null}

      {collection && mode === "browse" ? (
        <div className="grid gap-3 lg:grid-cols-[320px_1fr]">
          <section className="min-w-0">
            <form
              className="mb-2 flex flex-wrap items-center gap-1.5"
              onSubmit={(e) => {
                e.preventDefault();
                loadDays(1);
              }}
            >
              <input
                type="date"
                value={dayFilters.from}
                onChange={(e) => setDayFilters((f) => ({ ...f, from: e.target.value }))}
                className={`${inputClass} w-[130px]`}
                aria-label="From day"
                title="From"
              />
              <input
                type="date"
                value={dayFilters.to}
                onChange={(e) => setDayFilters((f) => ({ ...f, to: e.target.value }))}
                className={`${inputClass} w-[130px]`}
                aria-label="To day"
                title="To"
              />
              {(dayFilters.from || dayFilters.to) && (
                <button
                  type="button"
                  className={btnOutline}
                  onClick={() => setDayFilters({ from: "", to: "" })}
                  aria-label="Clear dates"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              {overview?.settings?.dryRun ? (
                <label className="flex items-center gap-1 text-[10px] text-stone-600">
                  <input
                    type="checkbox"
                    checked={includeDryRun}
                    onChange={(e) => setIncludeDryRun(e.target.checked)}
                  />
                  Show dry-run files
                </label>
              ) : null}
            </form>

            {daysError ? <div className={`${alertDanger} mb-2`}>{daysError}</div> : null}

            <div className={tableScrollShell}>
              <table className="w-full text-[11px]">
                <thead className={tableHeadClass}>
                  <tr>
                    <th className={thClass}>Day (UTC)</th>
                    <th className={`${thClass} text-right`}>Records</th>
                    <th className={`${thClass} text-right`}>Size</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {daysLoading && days.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-stone-500">
                        <Loader2 className="mx-auto h-4 w-4 animate-spin text-brand-600" />
                      </td>
                    </tr>
                  ) : days.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-stone-500">
                        Nothing archived yet for this collection.
                      </td>
                    </tr>
                  ) : (
                    days.map((d) => (
                      <tr
                        key={d.day}
                        tabIndex={0}
                        role="button"
                        onClick={() => {
                          setSelectedDay(d.day);
                          setSearch("");
                          setSearchDraft("");
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") setSelectedDay(d.day);
                        }}
                        className={`cursor-pointer hover:bg-canvas-muted/50 ${
                          d.day === selectedDay ? "bg-brand-50/60" : ""
                        }`}
                      >
                        <td className="whitespace-nowrap px-2 py-1.5 font-medium">
                          {formatDay(d.day)}
                          {d.dryRunOnly ? (
                            <span className="ml-1 rounded bg-amber-50 px-1 text-[9px] text-amber-700">dry run</span>
                          ) : null}
                        </td>
                        <td className="px-2 py-1.5 text-right tabular-nums">{fmtNum(d.records)}</td>
                        <td className="px-2 py-1.5 text-right tabular-nums text-stone-600">{formatBytes(d.bytes)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="mt-2 flex justify-end">
              <Pager page={daysPage} totalPages={daysTotalPages} loading={daysLoading} onPage={loadDays} />
            </div>
          </section>

          <section className="min-w-0">
            {!selectedDay ? (
              <div className="rounded-xl border border-dashed border-border py-16 text-center text-[11px] text-stone-500">
                Pick a day on the left to see its archived {current?.label?.toLowerCase() || "records"}.
              </div>
            ) : (
              <>
                <form
                  className="mb-2 flex flex-wrap items-center gap-1.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setSearch(searchDraft.trim());
                  }}
                >
                  <span className="mr-auto text-[12px] font-semibold">
                    {current?.label} · {formatDay(selectedDay)}
                  </span>
                  <div className="relative w-[200px]">
                    <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-stone-400" />
                    <input
                      value={searchDraft}
                      onChange={(e) => setSearchDraft(e.target.value)}
                      placeholder="Search any field"
                      className="w-full rounded-lg border border-border bg-white py-1.5 pl-7 pr-2 text-[11px] outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
                    />
                  </div>
                  <select
                    value={recordsLimit}
                    onChange={(e) => setRecordsLimit(parseInt(e.target.value, 10) || 50)}
                    className={`${inputClass} w-[100px]`}
                    aria-label="Per page"
                  >
                    {RECORD_LIMITS.map((n) => (
                      <option key={n} value={n}>
                        {n} / page
                      </option>
                    ))}
                  </select>
                  <button type="submit" className={btnPrimary}>
                    Search
                  </button>
                </form>

                {recordsError ? <div className={`${alertDanger} mb-2`}>{recordsError}</div> : null}

                <div className={tableScrollShell}>
                  <table className="min-w-[760px] w-full text-[11px]">
                    <thead className={tableHeadClass}>
                      <tr>
                        {columns.map((c) => (
                          <th key={c.key} className={thClass}>
                            {c.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {recordsLoading && records.length === 0 ? (
                        <tr>
                          <td colSpan={columns.length} className="py-10 text-center text-stone-500">
                            <span className="inline-flex items-center gap-2">
                              <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
                              Loading from cold storage…
                            </span>
                          </td>
                        </tr>
                      ) : records.length === 0 ? (
                        <tr>
                          <td colSpan={columns.length} className="py-10 text-center text-stone-500">
                            No records match.
                          </td>
                        </tr>
                      ) : (
                        records.map((r) => (
                          <tr
                            key={r._id}
                            tabIndex={0}
                            role="button"
                            onClick={() => setDetail(r)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") setDetail(r);
                            }}
                            className="cursor-pointer hover:bg-canvas-muted/50"
                          >
                            {columns.map((c) => (
                              <td
                                key={c.key}
                                className="max-w-[260px] truncate px-2 py-1.5 text-stone-700"
                                title={cellValue(r, c)}
                              >
                                {cellValue(r, c)}
                              </td>
                            ))}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-stone-500">
                    {fmtNum(recordsTotal)} record{recordsTotal === 1 ? "" : "s"}
                    {search ? ` matching “${search}”` : ""}
                  </p>
                  <Pager
                    page={recordsPage}
                    totalPages={recordsTotalPages}
                    loading={recordsLoading}
                    onPage={loadRecords}
                  />
                </div>

                {files.length ? (
                  <div className="mt-3 rounded-xl border border-border bg-white p-2">
                    <p className="mb-1 text-[10px] font-medium text-stone-600">Files for this day</p>
                    <ul className="space-y-1">
                      {files.map((f) => (
                        <li key={f.key} className="flex items-center justify-between gap-2 text-[10px]">
                          <span className="truncate font-mono text-stone-500" title={f.key}>
                            {f.key.split("/").pop()} · {fmtNum(f.records)} records · {formatBytes(f.bytes)}
                          </span>
                          <button type="button" className={btnOutline} onClick={() => downloadFile(f.key)}>
                            <Download className="mr-1 inline h-3 w-3" />
                            .jsonl.gz
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </>
            )}
          </section>
        </div>
      ) : null}

      {detail ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setDetail(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-xl bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border px-3 py-2">
              <span className="text-[12px] font-semibold">Archived record</span>
              <button type="button" className={btnOutline} onClick={() => setDetail(null)} aria-label="Close">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <pre className="max-h-[75vh] overflow-auto p-3 text-[11px] leading-relaxed text-stone-800">
              {JSON.stringify(detail, null, 2)}
            </pre>
          </div>
        </div>
      ) : null}
    </div>
  );
}
