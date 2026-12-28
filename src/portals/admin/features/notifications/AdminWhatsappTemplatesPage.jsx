import { useState, useEffect, useCallback } from "react";
import { adminNotificationApi } from "../../../../shared/api/notificationApi.js";
import {
  Alert,
  LoadingBlock,
  EmptyBlock,
  PaginationBar,
  TableActionBtn,
  inputClass,
  Field,
} from "./notificationsShared";
import { tableScrollShell, fieldClass } from "../../../../shared/lib/classNames";
import { formStickyFooter, btnPrimary, btnOutline } from "../../../../shared/ui/styles";
import { FormSection } from "../../../../shared/ui/formParts";
import { WhatsappTemplateConfigFields, FORM_INITIAL_TEMPLATE, rowToForm } from "./whatsappTemplateFormShared";
import { Crumbs } from "../../../../shared/ui/Crumbs";
import { ListActions } from "../../../../shared/ui/ListActions";
import { useSettled } from "../wallet/usePagedList";
import { RefreshCw, Pencil, Plus } from "lucide-react";

const PAGE_SIZE = 50;

const STATUS_STYLES = {
  APPROVED: "bg-emerald-50 text-emerald-800 border-emerald-200",
  PENDING: "bg-amber-50 text-amber-800 border-amber-200",
  REJECTED: "bg-red-50 text-red-800 border-red-200",
  PAUSED: "bg-stone-100 text-stone-700 border-stone-200",
  DISABLED: "bg-stone-100 text-stone-500 border-stone-200",
  DELETED: "bg-stone-100 text-stone-400 border-stone-200 line-through",
  UNKNOWN: "bg-stone-50 text-stone-600 border-stone-200",
};

function StatusBadge({ status }) {
  const key = String(status || "UNKNOWN").toUpperCase();
  const cls = STATUS_STYLES[key] || STATUS_STYLES.UNKNOWN;
  return (
    <span className={`inline-flex rounded-md border px-1.5 py-0.5 text-[12px] font-semibold uppercase ${cls}`}>
      {key}
    </span>
  );
}

export default function AdminWhatsappTemplatesPage() {
  const [list, setList] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const term = useSettled(search.trim());
  const [submitting, setSubmitting] = useState(false);
  const [modules, setModules] = useState({});

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState(FORM_INITIAL_TEMPLATE);

  const [configOpen, setConfigOpen] = useState(false);
  const [configRow, setConfigRow] = useState(null);
  const [configForm, setConfigForm] = useState(FORM_INITIAL_TEMPLATE);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  useEffect(() => {
    adminNotificationApi
      .listWhatsappModules()
      .then((data) => setModules(data?.modules ?? data?.data?.modules ?? {}))
      .catch(() => setModules({}));
  }, []);

  const loadPage = useCallback(
    async (pageNum = 1) => {
      setLoading(true);
      setError("");
      try {
        const params = { page: pageNum, limit: PAGE_SIZE };
        if (statusFilter) params.status = statusFilter;
        if (term) params.search = term;
        const data = await adminNotificationApi.listWhatsappTemplates(params);
        const items = data?.list ?? data?.data?.list ?? [];
        const tot = data?.total ?? data?.data?.total ?? 0;
        setList(Array.isArray(items) ? items : []);
        setTotal(Number(tot) || 0);
        setPage(data?.page ?? data?.data?.page ?? pageNum);
      } catch (e) {
        setError(e?.message || "Failed to load WhatsApp templates");
        setList([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    },
    [statusFilter, term],
  );

  useEffect(() => {
    loadPage(1);
  }, [loadPage]);

  const handleSync = async () => {
    setSyncing(true);
    setError("");
    setSuccess("");
    try {
      const data = await adminNotificationApi.syncWhatsappTemplates();
      const synced = data?.synced ?? data?.data?.synced ?? 0;
      const linked = data?.linkedFromEnv ?? data?.data?.linkedFromEnv ?? 0;
      setSuccess(`Synced ${synced} template(s) from Meta. Linked ${linked} from env.`);
      await loadPage(page);
    } catch (e) {
      setError(e?.message || "Sync failed. Check META_WHATSAPP_BUSINESS_ACCOUNT_ID in backend .env");
    } finally {
      setSyncing(false);
    }
  };

  const handleSeedEnv = async () => {
    setSyncing(true);
    setError("");
    setSuccess("");
    try {
      const data = await adminNotificationApi.seedWhatsappEnvMappings();
      const linked = data?.linkedFromEnv ?? data?.data?.linkedFromEnv ?? 0;
      setSuccess(`Linked ${linked} template key(s) from .env mappings.`);
      await loadPage(page);
    } catch (e) {
      setError(e?.message || "Failed to apply env mappings");
    } finally {
      setSyncing(false);
    }
  };

  const openCreate = () => {
    setError("");
    setSuccess("");
    setCreateForm(FORM_INITIAL_TEMPLATE);
    setCreateOpen(true);
  };

  const closeCreate = () => {
    setError("");
    setCreateOpen(false);
    setCreateForm(FORM_INITIAL_TEMPLATE);
  };

  const openConfig = (row) => {
    setError("");
    setSuccess("");
    setConfigRow(row);
    setConfigForm(rowToForm(row));
    setConfigOpen(true);
  };

  const closeConfig = () => {
    setError("");
    setConfigOpen(false);
    setConfigRow(null);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      const name = String(createForm.name || "").trim().toLowerCase().replace(/\s+/g, "_");
      if (!name || !createForm.bodyText?.trim()) {
        setError("Template name and body are required");
        setSubmitting(false);
        return;
      }
      await adminNotificationApi.createWhatsappTemplateOnMeta({
        name,
        language: createForm.language,
        category: createForm.category,
        module: createForm.module,
        bodyText: createForm.bodyText.trim(),
        variableSlots: createForm.variableSlots,
        headerConfig: createForm.headerConfig,
        footerText: createForm.footerText,
        buttons: createForm.buttons,
        templateKey: createForm.templateKey || undefined,
        attachedEventKeys: createForm.attachedEventKeys,
      });
      setSuccess("Template submitted to Meta (PENDING). Configure stays saved in DB.");
      closeCreate();
      await loadPage(1);
    } catch (err) {
      setError(err?.message || "Failed to create template");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    if (!configRow?._id) return;
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await adminNotificationApi.updateWhatsappTemplateConfig(configRow._id, {
        module: configForm.module,
        bodyText: configForm.bodyText,
        variableSlots: configForm.variableSlots,
        headerConfig: configForm.headerConfig,
        footerText: configForm.footerText,
        buttons: configForm.buttons,
        attachedEventKeys: configForm.attachedEventKeys,
        templateKey: configForm.templateKey || null,
      });
      setSuccess("Template configuration saved. Sends use this mapping when event fires.");
      closeConfig();
      await loadPage(page);
    } catch (err) {
      setError(err?.message || "Failed to save configuration");
    } finally {
      setSubmitting(false);
    }
  };

  const canEditMetaContent = (row) => {
    const st = String(row?.status || "").toUpperCase();
    if (!row?.metaTemplateId) return true;
    return ["REJECTED", "PAUSED", "DISABLED", "APPROVED"].includes(st);
  };

  const handleSaveAndResubmit = async (e) => {
    e.preventDefault();
    if (!configRow?._id) return;
    if (
      !window.confirm(
        "Save changes and send this template to Meta for review? Status will become PENDING until Meta approves."
      )
    ) {
      return;
    }
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await adminNotificationApi.resubmitWhatsappTemplateOnMeta(configRow._id, {
        module: configForm.module,
        bodyText: configForm.bodyText,
        variableSlots: configForm.variableSlots,
        headerConfig: configForm.headerConfig,
        footerText: configForm.footerText,
        buttons: configForm.buttons,
        attachedEventKeys: configForm.attachedEventKeys,
        templateKey: configForm.templateKey || null,
        category: configForm.category || configRow.category || "UTILITY",
      });
      setSuccess("Template updated on Meta and sent for review (PENDING).");
      closeConfig();
      await loadPage(page);
    } catch (err) {
      setError(err?.message || "Failed to submit for review");
    } finally {
      setSubmitting(false);
    }
  };

  if (createOpen) {
    return (
      <div className="text-stone-900">
        <Crumbs title="Create template" onBack={closeCreate} />
        {error ? <Alert>{error}</Alert> : null}
        <form onSubmit={handleCreate}>
          <WhatsappTemplateConfigFields form={createForm} setForm={setCreateForm} modules={modules}>
            <FormSection title="Meta details">
              <Field label="Template name" required>
                <input
                  type="text"
                  value={createForm.name}
                  onChange={(e) => setCreateForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="order_confirmation_v2"
                  className={fieldClass}
                  required
                />
              </Field>
              <div className="grid gap-2 sm:grid-cols-2">
                <Field label="Language">
                  <select
                    value={createForm.language}
                    onChange={(e) => setCreateForm((f) => ({ ...f, language: e.target.value }))}
                    className={fieldClass}
                  >
                    <option value="en">en</option>
                    <option value="en_US">en_US</option>
                  </select>
                </Field>
                <Field label="Category">
                  <select
                    value={createForm.category}
                    onChange={(e) => setCreateForm((f) => ({ ...f, category: e.target.value }))}
                    className={fieldClass}
                  >
                    <option value="UTILITY">UTILITY</option>
                    <option value="MARKETING">MARKETING</option>
                    <option value="AUTHENTICATION">AUTHENTICATION</option>
                  </select>
                </Field>
              </div>
            </FormSection>
          </WhatsappTemplateConfigFields>
          <div className={formStickyFooter}>
            <p className="mr-auto text-[12px] text-stone-500">Meta reviews every new template before it can be used.</p>
            <button type="button" onClick={closeCreate} className={btnOutline} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className={btnPrimary} disabled={submitting}>
              {submitting ? "Submitting…" : "Submit to Meta"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  if (configOpen && configRow) {
    const editable = canEditMetaContent(configRow);
    return (
      <div className="text-stone-900">
        <Crumbs title="Edit template" detail={configRow.metaTemplateName} onBack={closeConfig} />
        {error ? <Alert>{error}</Alert> : null}
        <form onSubmit={handleSaveConfig}>
          <WhatsappTemplateConfigFields
            form={configForm}
            setForm={setConfigForm}
            modules={modules}
            readOnlyMeta={!editable}
          >
            <FormSection title="Status">
              <StatusBadge status={configRow.status} />
              {configRow.rejectedReason ? (
                <p className="text-[12px] text-danger">Rejected: {configRow.rejectedReason}</p>
              ) : null}
              <p className="text-[12px] text-stone-600">
                {editable
                  ? "To change the header, body, footer or buttons, use Save and send for review. Meta has to approve them again."
                  : "Meta is reviewing this template, so its text is locked. You can still change the module and events."}
              </p>
            </FormSection>
          </WhatsappTemplateConfigFields>
          <div className={formStickyFooter}>
            <button type="button" onClick={closeConfig} className={btnOutline} disabled={submitting}>
              Cancel
            </button>
            <button
              type="submit"
              className={editable && configRow.metaTemplateId ? btnOutline : btnPrimary}
              disabled={submitting}
            >
              {submitting ? "Saving…" : "Save"}
            </button>
            {editable && configRow.metaTemplateId ? (
              <button type="button" className={btnPrimary} disabled={submitting} onClick={handleSaveAndResubmit}>
                {submitting ? "Submitting…" : "Save and send for review"}
              </button>
            ) : null}
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="text-stone-900">
      <div className="list-bar flex flex-wrap items-center gap-2">
        <h1 className="shrink-0">WhatsApp templates</h1>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name or key…"
          aria-label="Search templates"
          className={`${inputClass} w-[180px]`}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={inputClass}
          aria-label="Status"
        >
          <option value="">All statuses</option>
          <option value="APPROVED">Approved</option>
          <option value="PENDING">Pending</option>
          <option value="REJECTED">Rejected</option>
          <option value="DELETED">Deleted on Meta</option>
        </select>
        <ListActions>
          <button
            type="button"
            disabled={syncing}
            onClick={handleSeedEnv}
            className={btnOutline}
            title="Link templates to the keys set on the server"
          >
            Link server keys
          </button>
          <button type="button" disabled={syncing} onClick={handleSync} className={btnOutline}>
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} aria-hidden />
            Sync from Meta
          </button>
          <button type="button" onClick={openCreate} className={btnPrimary}>
            <Plus className="h-3.5 w-3.5" aria-hidden />
            Create
          </button>
        </ListActions>
      </div>

      {error ? <Alert>{error}</Alert> : null}
      {success ? <Alert variant="success">{success}</Alert> : null}

      {loading ? (
        <LoadingBlock />
      ) : list.length === 0 ? (
        <EmptyBlock message="No templates here. Create one or sync from Meta." />
      ) : (
        <div className={tableScrollShell}>
          <table className="w-full min-w-[900px] border-collapse text-left text-[12px]">
            <thead className="sticky top-0 z-10 bg-canvas-muted text-[12px] font-semibold uppercase tracking-wide text-stone-600">
              <tr>
                <th className="px-2 py-2">Meta name</th>
                <th className="px-2 py-2">Module</th>
                <th className="px-2 py-2">Events</th>
                <th className="px-2 py-2">Header</th>
                <th className="px-2 py-2">Buttons</th>
                <th className="px-2 py-2">Variables</th>
                <th className="px-2 py-2">Status</th>
                <th className="px-2 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.map((row) => (
                <tr key={row._id} className="hover:bg-canvas-muted/50">
                  <td className="px-2 py-2">
                    <span className="font-mono text-[12px] text-stone-800">{row.metaTemplateName}</span>
                    <p className="text-[12px] text-stone-500">{row.language}</p>
                  </td>
                  <td className="px-2 py-2 capitalize text-stone-600">{row.module || "order"}</td>
                  <td className="px-2 py-2">
                    {row.templateKey ? (
                      <span className="rounded bg-brand-50 px-1 py-0.5 text-[12px] font-medium text-brand-800">
                        ★ {row.templateKey}
                      </span>
                    ) : null}
                    {(row.attachedEventKeys || []).map((k) => (
                      <span
                        key={k}
                        className="ml-0.5 rounded bg-stone-100 px-1 py-0.5 text-[12px] text-stone-600"
                      >
                        {k}
                      </span>
                    ))}
                    {!row.templateKey && !(row.attachedEventKeys || []).length ? (
                      <span className="text-stone-400">—</span>
                    ) : null}
                  </td>
                  <td className="px-2 py-2 text-[12px] capitalize text-stone-600">
                    {row.headerConfig?.format && row.headerConfig.format !== "NONE"
                      ? row.headerConfig.format.toLowerCase()
                      : row.headerType || "—"}
                  </td>
                  <td className="px-2 py-2 text-[12px] text-stone-600">
                    {(row.buttons || []).length || "—"}
                  </td>
                  <td className="px-2 py-2 text-[12px] text-stone-600">
                    {(row.variableSlots || []).length > 0
                      ? row.variableSlots
                          .sort((a, b) => a.slot - b.slot)
                          .map((s) => `{{${s.slot}}}→${s.variableKey}`)
                          .join(", ")
                      : "—"}
                  </td>
                  <td className="px-2 py-2">
                    <StatusBadge status={row.status} />
                    {row.rejectedReason ? (
                      <p className="mt-0.5 max-w-[8rem] truncate text-[12px] text-red-600" title={row.rejectedReason}>
                        {row.rejectedReason}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-2 py-2 text-right">
                    <TableActionBtn title="Edit" onClick={() => openConfig(row)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </TableActionBtn>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PaginationBar
        page={page}
        totalPages={totalPages}
        total={total}
        shown={list.length}
        pageSize={PAGE_SIZE}
        noun="templates"
        disabled={loading}
        onPage={loadPage}
      />
    </div>
  );
}
