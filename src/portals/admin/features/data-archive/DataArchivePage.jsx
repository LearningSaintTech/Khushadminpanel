import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Loader2, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { dataArchiveApi } from "./dataArchiveApi";
import { prettyJson, simpleFields } from "../../../../shared/ui/readableRecord";
import { FilterChips } from "../../../../shared/ui/FilterChips";
import { PanelRow, PanelSection, SidePanel } from "../../../../shared/ui/SidePanel";
import { rowPanelProps } from "../../../../shared/ui/rowPanel";
import { Badge, Button, EmptyState, ErrorState, Input, Select } from "../../../../shared/ui/ui";

const th = "border-b border-line px-3 py-1.5 text-xs font-semibold";
const td = "border-b border-line px-3 py-1.5";

const DAYS_PAGE_SIZE = 31;
const RECORD_LIMITS = [50, 100, 200];

/** Columns shown per archived collection; the full record opens on click. `main` ones stay when space is short. */
const COLUMNS = {
  analyticsevents: [
    { key: "timestamp", label: "Time", date: true, main: true },
    { key: "eventType", label: "Event", main: true },
    { key: "channel", label: "Channel", main: true },
    { key: "userId", label: "User" },
    { key: "sessionId", label: "Session" },
    { key: "itemId", label: "Item" },
  ],
  auditlogs: [
    { key: "createdAt", label: "Time", date: true, main: true },
    { key: "userName", label: "User", main: true },
    { key: "role", label: "Role" },
    { key: "action", label: "Action" },
    { key: "moduleName", label: "Panel", fallback: "moduleKey" },
    { key: "description", label: "Task", fallback: "path", main: true },
    { key: "statusCode", label: "Status" },
  ],
  inappnotifications: [
    { key: "createdAt", label: "Time", date: true, main: true },
    { key: "userId", label: "User" },
    { key: "title", label: "Title", main: true },
    { key: "type", label: "Type", main: true },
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
  if (!enabled) return <Badge>Archiving off</Badge>;
  return dryRun ? <Badge tone="warning">Dry run, nothing deleted yet</Badge> : <Badge tone="success">Archiving every night</Badge>;
}

function Pager({ page, totalPages, onPage, loading }) {
  const button = "grid h-7 w-7 place-items-center rounded-md border border-line bg-paper text-ink-soft hover:border-line-strong disabled:opacity-40";
  return (
    <div className="flex items-center gap-1">
      <button type="button" className={button} disabled={loading || page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
        <ChevronLeft size={14} />
      </button>
      <span className="px-1 text-xs text-muted tabular-nums">Page {page} of {Math.max(1, totalPages)}</span>
      <button type="button" className={button} disabled={loading || page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Next page">
        <ChevronRight size={14} />
      </button>
    </div>
  );
}

function RowsSelect({ value, onChange }) {
  return (
    <label className="flex items-center gap-2 text-xs text-muted">
      <span className="hidden sm:inline">Rows</span>
      <Select className="w-[72px]" value={value} aria-label="Rows per page" onChange={(e) => onChange(parseInt(e.target.value, 10) || 50)}>
        {RECORD_LIMITS.map((n) => (
          <option key={n} value={n}>{n}</option>
        ))}
      </Select>
    </label>
  );
}

function Loading({ children }) {
  return (
    <p className="flex items-center justify-center gap-2 py-16 text-[13px] text-muted">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> {children}
    </p>
  );
}

/** One view inside the frame: a bar, a list that scrolls, and a footer that stays in place. */
function Pane({ bar, footer, className = "", children }) {
  return (
    <section className={`flex min-w-0 flex-1 flex-col ${className}`}>
      {bar ? <div className="shrink-0 border-b border-line px-3 py-1.5">{bar}</div> : null}
      <div className="scrollbar-thin min-h-0 flex-1 overflow-auto">{children}</div>
      {footer ? (
        <div className="flex min-h-10 shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-1 text-xs text-muted">{footer}</div>
      ) : null}
    </section>
  );
}

/** `rows`: { day, record }. With the details panel open only the main columns stay. */
function RecordsTable({ rows, columns, withDay = false, narrow, loading, openRecord, onOpen }) {
  const cls = (c) => (c.main ? "" : narrow ? "hidden" : "hidden md:table-cell");
  return (
    <table className={`w-full text-[13px] transition-opacity ${loading ? "opacity-60" : ""}`}>
      <thead className="sticky top-0 z-10">
        <tr className="text-left">
          {withDay ? <th className={th}>Day</th> : null}
          {columns.map((c) => (
            <th key={c.key} className={`${th} ${cls(c)}`}>{c.label}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ day, record }) => (
          <tr
            key={`${day}-${record._id}`}
            {...rowPanelProps({
              open: openRecord === record,
              onToggle: () => onOpen(openRecord === record ? null : record),
              label: `Show archived record: ${cellValue(record, columns[0])}`,
            })}
          >
            {withDay ? <td className={`${td} whitespace-nowrap text-muted`}>{formatDay(day)}</td> : null}
            {columns.map((c) => (
              <td key={c.key} className={`${td} ${c.date ? "whitespace-nowrap text-muted tabular-nums" : "max-w-[260px] truncate text-ink"} ${cls(c)}`} title={cellValue(record, c)}>
                {cellValue(record, c)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const MAX_RANGE_DAYS = 92;

function shiftDay(day, delta) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

/** Search one archived collection across many days at once. */
function RangeSearch({ collection, current, columns, includeDryRun, narrow, openRecord, onOpen }) {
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
    onOpen(null);
    setApplied({ from, to, q: text });
  };

  const page = result?.pagination?.page || 1;
  const total = result?.pagination?.total || 0;

  return (
    <Pane
      bar={
        <>
          <form className="flex flex-wrap items-center gap-2" onSubmit={submit}>
            <Input
              className="min-w-[200px] !w-auto flex-1"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="User id, name, phone, order id, event…"
              aria-label="Search text"
            />
            <Input type="date" className="!w-[136px]" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From day" />
            <span className="text-xs text-muted">to</span>
            <Input type="date" className="!w-[136px]" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To day" />
            <Button type="submit" loading={loading}>Search</Button>
          </form>
          {error ? <p role="alert" className="mt-1.5 text-xs text-danger-700">{error}</p> : null}
          {result?.truncated ? (
            <p className="mt-1.5 text-xs text-warning-700">
              More than {fmtNum(result.maxMatches)} records match. These are the newest {fmtNum(result.maxMatches)}; narrow the dates or the search text to see others.
            </p>
          ) : null}
        </>
      }
      footer={
        result ? (
          <>
            <p>
              {fmtNum(total)} match{total === 1 ? "" : "es"} · searched {fmtNum(result.scannedRecords)} records across {fmtNum(result.scannedDays)} archived day{result.scannedDays === 1 ? "" : "s"}
            </p>
            <div className="flex items-center gap-3">
              <RowsSelect value={limit} onChange={setLimit} />
              <Pager
                page={page}
                totalPages={result.pagination?.totalPages || 1}
                loading={loading}
                onPage={(p) => {
                  onOpen(null);
                  run(applied, p);
                }}
              />
            </div>
          </>
        ) : null
      }
    >
      {loading && !result ? (
        <Loading>Searching the archive…</Loading>
      ) : !applied || !result ? (
        <EmptyState
          icon="search"
          title={`Search archived ${current?.label?.toLowerCase() || "records"}`}
          description={`Looks through every day between the two dates (up to ${MAX_RANGE_DAYS} days), newest first. Shows up to 1,000 matches.`}
        />
      ) : !result.data?.length ? (
        <EmptyState icon="search" title="No archived records match" description="Try other dates or a shorter search text." />
      ) : (
        <RecordsTable withDay rows={result.data} columns={columns} narrow={narrow} loading={loading} openRecord={openRecord} onOpen={onOpen} />
      )}
    </Pane>
  );
}

function RecordPanel({ record, onClose }) {
  const isDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value);
  const when = record.createdAt || record.timestamp;
  return (
    <SidePanel docked title="Archived record" subtitle={when ? formatDateTime(when) : undefined} onClose={onClose}>
      <PanelSection title="Details">
        {simpleFields(record)
          .filter(([label]) => label !== "V")
          .map(([label, value]) => (
            <PanelRow key={label} label={label === "id" || label === "Id" ? "Record ID" : label}>
              <span className="break-all">{isDate(value) ? formatDateTime(value) : value}</span>
            </PanelRow>
          ))}
      </PanelSection>
      <details className="rounded-lg border border-line">
        <summary className="cursor-pointer px-3 py-2 text-[13px] font-medium text-ink-soft hover:text-ink">Full record</summary>
        <pre className="scrollbar-thin overflow-auto border-t border-line p-3 font-mono text-[12px] text-ink">{prettyJson(record)}</pre>
      </details>
    </SidePanel>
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
  const [showFiles, setShowFiles] = useState(false);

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

  const closePanel = () => {
    setDetail(null);
    setShowFiles(false);
  };
  const openRecord = (record) => {
    setShowFiles(false);
    setDetail(record);
  };
  const pickDay = (day) => {
    closePanel();
    setSelectedDay(day);
    setSearch("");
    setSearchDraft("");
  };

  const lastRun = overview?.recentRuns?.[0];
  const archiveOf = (c) => (includeDryRun && !c.archived.records ? c.dryRun : c.archived);
  const arch = current ? archiveOf(current) : null;
  const what = current?.label?.toLowerCase() || "records";
  const hasDayFilter = Boolean(dayFilters.from || dayFilters.to);
  const nothingArchived = !daysLoading && !daysError && !days.length && !hasDayFilter;
  const panelOpen = Boolean(detail) || (showFiles && files.length > 0);

  if (!overview) {
    return (
      <div className="grid h-full min-h-[440px] place-items-center rounded-xl border border-line bg-paper shadow-sm">
        <h1 className="sr-only">Data archive</h1>
        {overviewError ? (
          <ErrorState title="The archive could not be loaded" message={overviewError} onRetry={loadOverview} />
        ) : (
          <Loading>Loading…</Loading>
        )}
      </div>
    );
  }

  const facts = [
    ["Kept live", `${current?.keepDays ?? "—"} days`],
    ["Archive size", formatBytes(arch?.bytes)],
    ["Archived days", arch?.firstDay ? `${formatDay(arch.firstDay)} – ${formatDay(arch.lastDay)}` : "None yet"],
    [
      "Last run",
      lastRun
        ? `${formatDateTime(lastRun.startedAt)}, ${lastRun.status}${lastRun.dryRun ? " (dry run)" : ""}${lastRun.error ? `: ${lastRun.error}` : ""}`
        : "Never",
    ],
  ];

  return (
    <div className="flex h-full min-h-[560px] flex-col rounded-xl border border-line bg-paper shadow-sm">
      <h1 className="sr-only">Data archive</h1>

      <div className="grid shrink-0 grid-cols-3 border-b border-line" role="group" aria-label="What to look at">
        {overview.collections.map((c) => {
          const active = c.name === collection;
          return (
            <button
              key={c.name}
              type="button"
              aria-pressed={active}
              onClick={() => {
                closePanel();
                setCollection(c.name);
              }}
              className={`min-w-0 border-b-2 px-3 py-1.5 text-left transition-colors not-last:border-r not-last:border-r-line first:rounded-tl-xl last:rounded-tr-xl ${
                active ? "border-b-brand-600 bg-paper" : "border-b-transparent bg-canvas hover:bg-sunken"
              }`}
            >
              <span className={`block text-[13px] font-semibold ${active ? "text-ink" : "text-ink-soft"}`}>{c.label}</span>
              <span className="block text-xs text-muted tabular-nums">
                {fmtNum(c.liveRecords)} live · {fmtNum(archiveOf(c).records)} archived
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-1.5 border-b border-line px-3 py-1.5">
        <dl className="flex flex-wrap gap-x-6 gap-y-1 text-xs">
          {facts.map(([label, value]) => (
            <div key={label} className="flex gap-1.5">
              <dt className="text-muted">{label}</dt>
              <dd className="font-medium text-ink tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {overview.settings?.dryRun ? (
            <label className="flex items-center gap-1.5 text-xs text-ink-soft">
              <input type="checkbox" checked={includeDryRun} onChange={(e) => setIncludeDryRun(e.target.checked)} />
              Show dry-run files
            </label>
          ) : null}
          <ModeBadge settings={overview.settings} />
          <FilterChips
            label="Archive view"
            options={[
              { key: "browse", label: "Browse by day" },
              { key: "search", label: "Search dates" },
            ]}
            value={mode}
            onChange={(next) => {
              closePanel();
              setMode(next);
            }}
          />
          <button
            type="button"
            onClick={() => {
              loadOverview();
              loadDays(daysPage);
            }}
            aria-label="Refresh"
            title="Refresh"
            className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-sunken hover:text-ink"
          >
            <RefreshCw size={14} />
          </button>
        </div>
        {overviewError ? <p role="alert" className="w-full text-xs text-danger-700">{overviewError}</p> : null}
      </div>

      <div className="flex min-h-0 flex-1">
        {mode === "search" ? (
          <RangeSearch
            collection={collection}
            current={current}
            columns={columns}
            includeDryRun={includeDryRun}
            narrow={panelOpen}
            openRecord={detail}
            onOpen={openRecord}
          />
        ) : nothingArchived ? (
          <div className="grid flex-1 place-items-center">
            <EmptyState
              title={`No ${what} archived yet`}
              description={`${
                overview.settings?.enabled
                  ? `The archive runs ${describeSchedule(overview.settings.schedule)}.`
                  : `Archiving is off. When it is on, it runs ${describeSchedule(overview.settings?.schedule)}.`
              } It moves records older than ${current?.keepDays ?? "—"} days out of the live database, and you can read them here by day.`}
            />
          </div>
        ) : (
          <>
            <aside aria-label="Archived days" className={`w-full shrink-0 flex-col border-line md:flex md:w-[296px] md:border-r ${selectedDay ? "hidden" : "flex"}`}>
              <div className="shrink-0 border-b border-line px-3 py-2">
                <div className="flex items-center gap-1.5">
                  <Input type="date" className="!w-auto min-w-0 flex-1 !px-2" value={dayFilters.from} onChange={(e) => setDayFilters((f) => ({ ...f, from: e.target.value }))} aria-label="From day" title="From" />
                  <Input type="date" className="!w-auto min-w-0 flex-1 !px-2" value={dayFilters.to} onChange={(e) => setDayFilters((f) => ({ ...f, to: e.target.value }))} aria-label="To day" title="To" />
                </div>
                {hasDayFilter ? (
                  <button type="button" className="mt-1.5 text-xs font-medium text-muted hover:text-ink" onClick={() => setDayFilters({ from: "", to: "" })}>
                    Clear dates
                  </button>
                ) : null}
              </div>
              <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto">
                {daysError ? (
                  <ErrorState title="Days could not be loaded" message={daysError} onRetry={() => loadDays(daysPage)} />
                ) : daysLoading && !days.length ? (
                  <Loading>Loading days…</Loading>
                ) : !days.length ? (
                  <EmptyState title="No archived days" description="Nothing was archived between these dates." />
                ) : (
                  <ul>
                    {days.map((d) => (
                      <li key={d.day}>
                        <button
                          type="button"
                          aria-pressed={d.day === selectedDay}
                          onClick={() => pickDay(d.day)}
                          className={`flex w-full items-center justify-between gap-2 border-b border-line px-4 py-2.5 text-left ${d.day === selectedDay ? "bg-brand-50" : "hover:bg-canvas"}`}
                        >
                          <span>
                            <span className="block text-[13px] font-medium text-ink">{formatDay(d.day)}</span>
                            <span className="block text-xs text-muted tabular-nums">{fmtNum(d.records)} records · {formatBytes(d.bytes)}</span>
                          </span>
                          {d.dryRunOnly ? <Badge tone="warning">Dry run</Badge> : null}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="flex min-h-10 shrink-0 items-center justify-between gap-2 border-t border-line px-3 py-1 text-xs text-muted">
                <span>Days in UTC</span>
                <Pager page={daysPage} totalPages={daysTotalPages} loading={daysLoading} onPage={loadDays} />
              </div>
            </aside>

            {!selectedDay ? (
              <div className="hidden min-w-0 flex-1 place-items-center md:grid">
                <EmptyState title="Pick a day" description={`Choose a day on the left to read its archived ${what}.`} />
              </div>
            ) : (
              <Pane
                bar={
                  <form
                    className="flex flex-wrap items-center gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      closePanel();
                      setSearch(searchDraft.trim());
                    }}
                  >
                    <button type="button" className="-ml-1 rounded-md p-1 text-muted hover:bg-sunken md:hidden" onClick={() => pickDay("")} aria-label="Back to days">
                      <ChevronLeft size={18} />
                    </button>
                    <h2 className="mr-auto text-[13px] font-semibold text-ink">{formatDay(selectedDay)}</h2>
                    <Input className="!w-[180px]" value={searchDraft} onChange={(e) => setSearchDraft(e.target.value)} placeholder="Search any field" aria-label="Search this day" />
                    <Button type="submit" variant="secondary">Search</Button>
                    {files.length ? (
                      <Button
                        variant="secondary"
                        aria-pressed={showFiles}
                        onClick={() => {
                          setDetail(null);
                          setShowFiles(!showFiles);
                        }}
                      >
                        <Download size={14} aria-hidden /> Files ({files.length})
                      </Button>
                    ) : null}
                  </form>
                }
                footer={
                  <>
                    <p>
                      {fmtNum(recordsTotal)} record{recordsTotal === 1 ? "" : "s"}
                      {search ? ` matching “${search}”` : ""}
                    </p>
                    <div className="flex items-center gap-3">
                      <RowsSelect value={recordsLimit} onChange={setRecordsLimit} />
                      <Pager
                        page={recordsPage}
                        totalPages={recordsTotalPages}
                        loading={recordsLoading}
                        onPage={(p) => {
                          closePanel();
                          loadRecords(p);
                        }}
                      />
                    </div>
                  </>
                }
              >
                {recordsError ? (
                  <ErrorState title="Records could not be loaded" message={recordsError} onRetry={() => loadRecords(recordsPage)} />
                ) : recordsLoading && !records.length ? (
                  <Loading>Loading from the archive…</Loading>
                ) : !records.length ? (
                  <EmptyState icon="search" title="No records match" />
                ) : (
                  <RecordsTable
                    rows={records.map((record) => ({ day: selectedDay, record }))}
                    columns={columns}
                    narrow={panelOpen}
                    loading={recordsLoading}
                    openRecord={detail}
                    onOpen={openRecord}
                  />
                )}
              </Pane>
            )}
          </>
        )}

        {detail ? (
          <RecordPanel record={detail} onClose={closePanel} />
        ) : panelOpen ? (
          <SidePanel docked title={`Files for ${formatDay(selectedDay)}`} subtitle="Compressed text files, one record per line" onClose={closePanel}>
            <ul className="space-y-2">
              {files.map((f) => (
                <li key={f.key} className="flex items-center gap-3 rounded-lg border border-line px-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] text-ink" title={f.key}>{f.key.split("/").pop()}</span>
                    <span className="block text-xs text-muted tabular-nums">{fmtNum(f.records)} records · {formatBytes(f.bytes)}</span>
                  </span>
                  <Button variant="secondary" size="sm" onClick={() => downloadFile(f.key)}>Download</Button>
                </li>
              ))}
            </ul>
          </SidePanel>
        ) : null}
      </div>
    </div>
  );
}
