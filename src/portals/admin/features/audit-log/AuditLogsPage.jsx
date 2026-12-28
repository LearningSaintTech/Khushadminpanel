import { useCallback, useEffect, useMemo, useState } from "react";
import { auditLogApi } from "./auditLogApi";
import { moduleAccessApi } from "../subadmins/moduleAccessApi";
import { CircleCheck, CircleX, Loader2 } from "lucide-react";
import { ActiveFilters, FilterMenu } from "../../../../shared/ui/FilterMenu";
import { ListWorkspace } from "../../../../shared/ui/ListWorkspace";
import { PanelRow, PanelSection, SidePanel } from "../../../../shared/ui/SidePanel";
import { rowPanelProps } from "../../../../shared/ui/rowPanel";
import { Badge, Button, EmptyState, ErrorState, Field, Input, Select } from "../../../../shared/ui/ui";
import { prettyJson, simpleFields } from "../../../../shared/ui/readableRecord";

const LIMIT_OPTIONS = [20, 50, 100, 200];
const EMPTY_FILTERS = {
  role: "",
  moduleKey: "",
  userName: "",
  operation: "",
  statusCode: "",
  from: "",
  to: "",
};

function formatRoleLabel(role) {
  const r = String(role || "").toLowerCase();
  if (r === "super_subadmin") return "Super subadmin";
  if (r === "subadmin") return "Subadmin";
  if (r === "admin") return "Admin";
  return role || "—";
}

function displayActor(row) {
  if (row?.userName) return row.userName;
  if (row?.userId) return String(row.userId).slice(-8);
  return "—";
}

function displayModule(row) {
  if (row?.moduleName) return row.moduleName;
  if (row?.moduleKey) return row.moduleKey;
  return "—";
}

function formatDate(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function describeTask(row) {
  const stored = row?.action;
  if (stored === "CREATE" || stored === "UPDATE" || stored === "DELETE") {
    const moduleKey = row?.moduleKey || "unknown-module";
    const id = row?.entityId ? ` #${row.entityId}` : "";
    return `${stored}${id} (${moduleKey})`;
  }

  const moduleKey = row?.moduleKey || "unknown-module";
  const method = (row?.method || "").toUpperCase();
  const routeLower = String(row?.routePath || row?.path || "").toLowerCase();

  let action = "Access";
  if (method === "GET") action = "Read";
  else if (method === "POST") action = "Create";
  else if (method === "PUT" || method === "PATCH") action = "Update";
  else if (method === "DELETE") action = "Delete";

  if (routeLower.includes("audit-logs")) action = "View";
  if (routeLower.includes("module-access")) action = "Manage module access";
  if (routeLower.includes("toggle")) action = "Toggle status";
  if (routeLower.includes("read-all") || routeLower.includes("read/")) action = "Mark as read";
  if (routeLower.includes("webhook")) action = "Webhook";

  return `${action} (${moduleKey})`;
}

function displayTask(row) {
  const d = row?.description;
  if (d && String(d).trim()) return String(d).trim();
  return describeTask(row);
}

/** What happened, in the server's own words when it said something useful; else the stored summary. */
function activityText(row) {
  const message = row?.responseBody?.message;
  if (typeof message === "string" && message.trim().includes(" ")) return message.trim();
  return displayTask(row).replace(/ \(ID: [^)]+\)/, "").replace(/\.$/, "");
}

function areaName(row) {
  const name = displayModule(row).replace(/[-_]/g, " ");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

const ACTION_KINDS = {
  CREATE: { label: "Created", tone: "success" },
  UPDATE: { label: "Updated", tone: "info" },
  DELETE: { label: "Deleted", tone: "danger" },
  READ: { label: "Viewed", tone: "neutral" },
};

function actionKind(row) {
  return ACTION_KINDS[String(row?.action || "").toUpperCase()] || { label: row?.action || "—", tone: "neutral" };
}

function formatDay(val) {
  const d = new Date(val);
  if (!val || Number.isNaN(d.getTime())) return "No date";
  const text = d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const daysAgo = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 864e5);
  return daysAgo === 0 ? `Today, ${text}` : daysAgo === 1 ? `Yesterday, ${text}` : text;
}

function formatTime(val) {
  const d = new Date(val);
  return !val || Number.isNaN(d.getTime()) ? "—" : d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function Result({ code }) {
  if (code == null) return <span className="text-muted">—</span>;
  const failed = Number(code) >= 400;
  return (
    <span className={`inline-flex items-center gap-1 ${failed ? "text-danger-700" : "text-success-700"}`}>
      {failed ? <CircleX size={14} aria-hidden /> : <CircleCheck size={14} aria-hidden />}
      {failed ? `Failed (${code})` : "Done"}
    </span>
  );
}

const th = "border-b border-line px-3 py-1.5 text-xs font-semibold";
const td = "border-b border-line px-3 py-1.5 align-top";

export default function AuditLogsPage() {
  const [list, setList] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedLog, setSelectedLog] = useState(null);
  const [draftFilters, setDraftFilters] = useState(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS);
  const [panelOptions, setPanelOptions] = useState([]);

  useEffect(() => {
    moduleAccessApi
      .getMeta()
      .then((meta) => {
        const panels = meta?.panels || [];
        setPanelOptions(
          panels
            .map((p) => ({ value: p.key, label: p.name || p.key }))
            .sort((a, b) => a.label.localeCompare(b.label)),
        );
      })
      .catch(() => setPanelOptions([]));
  }, []);

  const roleOptions = useMemo(
    () => [
      { value: "", label: "All roles" },
      { value: "admin", label: "Admin" },
      { value: "subadmin", label: "Subadmin" },
      { value: "super_subadmin", label: "Super subadmin" },
    ],
    [],
  );

  const crudOptions = useMemo(
    () => [
      { value: "", label: "Mutations only" },
      { value: "create", label: "Create" },
      { value: "update", label: "Update" },
      { value: "delete", label: "Delete" },
      { value: "read", label: "Read (legacy)" },
    ],
    [],
  );

  const loadPage = useCallback(
    async (pageNum = 1) => {
      setLoading(true);
      setError("");
      const params = { page: pageNum, limit };
      if (appliedFilters.role) params.role = appliedFilters.role;
      if (appliedFilters.moduleKey) params.moduleKey = appliedFilters.moduleKey;
      if (appliedFilters.userName) params.userName = appliedFilters.userName;
      if (appliedFilters.operation) params.operation = appliedFilters.operation;
      if (appliedFilters.statusCode) params.statusCode = appliedFilters.statusCode;
      if (appliedFilters.from) params.from = appliedFilters.from;
      if (appliedFilters.to) params.to = appliedFilters.to;

      try {
        const data = await auditLogApi.listAuditLogs(params);
        const items = data?.data ?? [];
        const p = data?.pagination ?? {};
        setList(items);
        setTotal(p.total ?? 0);
        setPage(p.page ?? pageNum);
        setTotalPages(p.totalPages ?? 1);
      } catch (e) {
        setError(e?.message || "Failed to load audit logs");
        setList([]);
        setTotal(0);
        setTotalPages(1);
      } finally {
        setLoading(false);
      }
    },
    [appliedFilters, limit],
  );

  useEffect(() => {
    loadPage(1);
  }, [appliedFilters, limit]);

  const applyFilters = () => {
    setAppliedFilters({ ...draftFilters });
    setPage(1);
  };

  const resetFilters = () => {
    setDraftFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setPage(1);
  };

  const setDraft = (key) => (e) => setDraftFilters((f) => ({ ...f, [key]: e.target.value }));

  const removeFilter = (key) => {
    setAppliedFilters((f) => ({ ...f, [key]: "" }));
    setPage(1);
  };

  const optionLabel = (options, value) => options.find((o) => o.value === value)?.label || value;
  const activeFilters = [
    ["userName", (v) => `User: ${v}`],
    ["role", (v) => `Role: ${optionLabel(roleOptions, v)}`],
    ["operation", (v) => `Action: ${optionLabel(crudOptions, v)}`],
    ["moduleKey", (v) => `Panel: ${optionLabel(panelOptions, v)}`],
    ["statusCode", (v) => `Status: ${v}`],
    ["from", (v) => `From: ${v}`],
    ["to", (v) => `To: ${v}`],
  ]
    .filter(([key]) => appliedFilters[key])
    .map(([key, label]) => ({ key, label: label(appliedFilters[key]) }));

  const goToPage = (next) => {
    const safe = Math.max(1, Math.min(totalPages, next));
    if (safe === page) return;
    setPage(safe);
    loadPage(safe);
  };

  const rangeStart = total === 0 ? 0 : (page - 1) * limit + 1;
  const rangeEnd = total === 0 ? 0 : Math.min(page * limit, total);

  const days = [];
  for (const row of list) {
    const day = formatDay(row.createdAt);
    if (days.at(-1)?.day !== day) days.push({ day, rows: [] });
    days.at(-1).rows.push(row);
  }

  const renderPanel = () => {
    const log = selectedLog;
    if (!log) return null;
    const kind = actionKind(log);
    const sent = simpleFields(log.requestBody);
    const technical = [
      ["Stored summary", displayTask(log)],
      ["Module key", log.moduleKey],
      ["Method", log.method],
      ["Status code", log.statusCode],
      ["Route", log.routePath],
      ["Full address", log.path],
      ["IP address", log.ip],
      ["Device", log.userAgent],
      ["Time taken", log.durationMs != null ? `${log.durationMs} ms` : ""],
    ].filter(([, value]) => value != null && value !== "");
    const raw = [
      ["Changes", log.changes],
      ["Sent", log.requestBody],
      ["Query", log.query],
      ["Parameters", log.params],
      ["Answer", log.responseBody ?? log.changes?.response],
    ].filter(([, value]) => value != null && (typeof value !== "object" || Object.keys(value).length));
    return (
      <SidePanel docked title={activityText(log)} subtitle={formatDate(log.createdAt)} onClose={() => setSelectedLog(null)}>
        <PanelSection title="Details">
          <PanelRow label="Done by">{displayActor(log)}</PanelRow>
          <PanelRow label="Role">{formatRoleLabel(log.role)}</PanelRow>
          <PanelRow label="Action"><Badge tone={kind.tone}>{kind.label}</Badge></PanelRow>
          <PanelRow label="Area">{areaName(log)}</PanelRow>
          {log.entityId ? <PanelRow label="Record ID"><span className="font-mono text-xs">{log.entityId}</span></PanelRow> : null}
          <PanelRow label="Result"><Result code={log.statusCode} /></PanelRow>
        </PanelSection>
        {sent.length ? (
          <PanelSection title="What was entered">
            {sent.map(([label, value]) => (
              <PanelRow key={label} label={label}>{value}</PanelRow>
            ))}
          </PanelSection>
        ) : null}
        <details className="rounded-lg border border-line">
          <summary className="cursor-pointer px-3 py-2 text-[13px] font-medium text-ink-soft hover:text-ink">Technical details</summary>
          <dl className="space-y-2 border-t border-line px-3 py-3 text-xs">
            {technical.map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted">{label}</dt>
                <dd className="break-all text-ink">{value}</dd>
              </div>
            ))}
            {raw.map(([label, value]) => (
              <div key={label}>
                <dt className="mb-1 text-muted">{label}</dt>
                <dd>
                  <pre className="scrollbar-thin max-h-60 overflow-auto rounded-md bg-sunken p-2 font-mono text-[12px] text-ink">{prettyJson(value)}</pre>
                </dd>
              </div>
            ))}
          </dl>
        </details>
      </SidePanel>
    );
  };

  return (
    <>
      <h1 className="sr-only">Audit logs</h1>
      <ListWorkspace
        panel={renderPanel()}
        toolbar={
          <>
            <p className="text-[13px] text-muted">
              <span className="font-semibold text-ink tabular-nums">{total.toLocaleString("en-IN")}</span>{" "}
              {total === 1 ? "entry" : "entries"}
            </p>
            <ActiveFilters items={activeFilters} onRemove={removeFilter} onClear={resetFilters} />
            <div className="ml-auto">
            <FilterMenu
              count={activeFilters.length}
              onOpen={() => setDraftFilters(appliedFilters)}
              onApply={applyFilters}
              onReset={resetFilters}
            >
              <Field label="User name" htmlFor="audit-user" className="col-span-2">
                <Input id="audit-user" value={draftFilters.userName} onChange={setDraft("userName")} placeholder="Any user" />
              </Field>
              <Field label="Role" htmlFor="audit-role">
                <Select id="audit-role" value={draftFilters.role} onChange={setDraft("role")}>
                  {roleOptions.map((o) => (
                    <option key={o.value || "all"} value={o.value}>{o.label}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Action" htmlFor="audit-action">
                <Select id="audit-action" value={draftFilters.operation} onChange={setDraft("operation")}>
                  {crudOptions.map((o) => (
                    <option key={o.value || "all"} value={o.value}>{o.label}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Panel" htmlFor="audit-panel">
                <Select id="audit-panel" value={draftFilters.moduleKey} onChange={setDraft("moduleKey")}>
                  <option value="">All panels</option>
                  {panelOptions.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Status code" htmlFor="audit-status">
                <Input id="audit-status" value={draftFilters.statusCode} onChange={setDraft("statusCode")} placeholder="e.g. 200" />
              </Field>
              <Field label="From" htmlFor="audit-from">
                <Input id="audit-from" type="date" value={draftFilters.from} onChange={setDraft("from")} />
              </Field>
              <Field label="To" htmlFor="audit-to">
                <Input id="audit-to" type="date" value={draftFilters.to} onChange={setDraft("to")} />
              </Field>
            </FilterMenu>
            </div>
          </>
        }
        footer={
          <>
            <p className="text-xs text-muted tabular-nums">
              {total ? `${rangeStart}–${rangeEnd} of ${total.toLocaleString("en-IN")}` : "No entries"}
            </p>
            <div className="flex items-center gap-2 text-xs text-muted">
              <label className="flex items-center gap-2">
                <span className="hidden sm:inline">Rows</span>
                <Select
                  className="w-[72px]"
                  value={limit}
                  aria-label="Rows per page"
                  onChange={(e) => {
                    setLimit(parseInt(e.target.value, 10) || 20);
                    setPage(1);
                  }}
                >
                  {LIMIT_OPTIONS.map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </Select>
              </label>
              <span className="px-1 tabular-nums">Page {page} of {totalPages}</span>
              <Button variant="secondary" size="sm" disabled={loading || page <= 1} onClick={() => goToPage(page - 1)}>Previous</Button>
              <Button variant="secondary" size="sm" disabled={loading || page >= totalPages} onClick={() => goToPage(page + 1)}>Next</Button>
            </div>
          </>
        }
      >
        {error ? (
          <ErrorState title="Audit logs could not be loaded" message={error} onRetry={() => loadPage(page)} />
        ) : loading && !list.length ? (
          <p className="flex items-center justify-center gap-2 py-16 text-[13px] text-muted">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading…
          </p>
        ) : !list.length ? (
          <EmptyState title="No entries found" description={activeFilters.length ? "Try removing a filter." : undefined} />
        ) : (
          <table className={`w-full text-[13px] transition-opacity ${loading ? "opacity-60" : ""}`}>
            <thead className="sticky top-0 z-10">
              <tr className="text-left">
                <th className={`${th} w-[104px]`}>Time</th>
                <th className={th}>Activity</th>
                <th className={`${th} hidden w-[190px] sm:table-cell`}>Done by</th>
                <th className={`${th} hidden w-[110px] md:table-cell`}>Action</th>
                <th className={`${th} hidden w-[110px] md:table-cell`}>Result</th>
              </tr>
            </thead>
            {days.map(({ day, rows }) => (
              <tbody key={day}>
                <tr>
                  <th scope="rowgroup" colSpan={5} className="border-b border-line bg-canvas px-3 py-1 text-left text-xs font-semibold text-muted">
                    {day}
                  </th>
                </tr>
                {rows.map((row) => {
                  const kind = actionKind(row);
                  return (
                    <tr
                      key={row._id}
                      {...rowPanelProps({
                        open: selectedLog?._id === row._id,
                        onToggle: () => setSelectedLog((open) => (open?._id === row._id ? null : row)),
                        label: `Show log: ${activityText(row)}`,
                      })}
                    >
                      <td className={`${td} whitespace-nowrap text-muted tabular-nums`}>{formatTime(row.createdAt)}</td>
                      <td className={td}>
                        <div className="lg:flex lg:items-baseline lg:gap-2">
                          <span className="line-clamp-2 font-medium text-ink">{activityText(row)}</span>
                          <span className="block shrink-0 text-xs text-muted">
                            {areaName(row)}
                            <span className="sm:hidden"> · {displayActor(row)}</span>
                          </span>
                        </div>
                      </td>
                      <td className={`${td} hidden sm:table-cell`}>
                        <div className="lg:flex lg:items-baseline lg:gap-2">
                          <span className="block truncate text-ink">{displayActor(row)}</span>
                          <span className="block shrink-0 text-xs text-muted">{formatRoleLabel(row.role)}</span>
                        </div>
                      </td>
                      <td className={`${td} hidden md:table-cell`}><Badge tone={kind.tone}>{kind.label}</Badge></td>
                      <td className={`${td} hidden md:table-cell`}><Result code={row.statusCode} /></td>
                    </tr>
                  );
                })}
              </tbody>
            ))}
          </table>
        )}
      </ListWorkspace>
    </>
  );
}
