import { useEffect, useMemo, useState } from "react";
import {
  createDesignerListingTemplate,
  deleteDesignerListingTemplate,
  listDesignerListingTemplates,
  updateDesignerListingTemplate,
} from "../designerApi";
import { extractBackendMessages } from "../../../shared/api/extractBackendMessages";
import { Plus, Trash2 } from "lucide-react";
import { Crumbs } from "../../../shared/ui/Crumbs";
import { CreateButton, DeleteAction, EditAction, ListBar, ListError, OnOff, PageBar, RowActions, TableMessage } from "../../../shared/ui/ListBar";
import { btnOutline, btnPrimary, fieldClass } from "../../../shared/ui/styles";
import { Alert } from "../../../shared/ui/ui";
import { CARE_ICON_OPTIONS } from "../../../shared/catalog/designerCareIconOptions";

const emptyInstruction = () => ({
  text: "",
  iconKey: "",
  iconUrl: "",
});

const buildInitialForm = () => ({
  name: "",
  description: "",
  isActive: true,
  shortDescription: "",
  longDescription: "",
  metaTitle: "",
  metaDescription: "",
  metaTagsStr: "",
  careDescription: "",
  instructions: [],
});

const metaTagsToInputStr = (tags) =>
  Array.isArray(tags)
    ? tags.map((t) => String(t || "").trim()).filter(Boolean).join(", ")
    : "";

const parseMetaTagsStr = (str) =>
  String(str || "")
    .split(/[,;]/)
    .map((t) => t.trim())
    .filter(Boolean);

const mapCareToForm = (row) => {
  const care = row?.care && typeof row.care === "object" ? row.care : {};
  const instructions = Array.isArray(care.instructions)
    ? care.instructions.map((inst) => ({
        text: inst?.text || "",
        iconKey: inst?.iconKey || "",
        iconUrl: inst?.iconUrl || "",
      }))
    : [];
  return {
    careDescription: care.description || "",
    instructions: instructions.length ? instructions : [],
  };
};

const DesignerListingTemplateManager = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState(buildInitialForm());
  const [errors, setErrors] = useState([]);
  const [successMsg, setSuccessMsg] = useState("");

  const isEditing = useMemo(() => Boolean(editingId), [editingId]);

  const fetchRows = async () => {
    setLoading(true);
    setErrors([]);
    try {
      const res = await listDesignerListingTemplates({
        page,
        limit,
        ...(search ? { search: search } : {}),
      });
      if (res?.success) {
        setRows(res?.data?.items || []);
        setPagination(res?.data?.pagination || { totalPages: 1, total: 0 });
      } else {
        setErrors(extractBackendMessages(res || { message: "Could not load templates." }));
      }
    } catch (e) {
      setErrors(extractBackendMessages(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRows();
  }, [page, limit, search]);

  const resetForm = () => {
    setForm(buildInitialForm());
    setEditingId("");
    setShowForm(false);
  };

  const openCreate = () => {
    setErrors([]);
    setSuccessMsg("");
    setForm(buildInitialForm());
    setEditingId("");
    setShowForm(true);
  };

  const openEdit = (row) => {
    setErrors([]);
    setSuccessMsg("");
    setEditingId(row?._id || "");
    const care = mapCareToForm(row);
    setForm({
      name: row?.name || "",
      description: row?.description || "",
      isActive: row?.isActive !== false,
      shortDescription: row?.shortDescription || "",
      longDescription: row?.longDescription || "",
      metaTitle: row?.metaTitle || "",
      metaDescription: row?.metaDescription || "",
      metaTagsStr: metaTagsToInputStr(row?.metaTags),
      careDescription: care.careDescription,
      instructions: care.instructions.length ? care.instructions : [emptyInstruction()],
    });
    setShowForm(true);
  };

  const addInstruction = () =>
    setForm((s) => ({
      ...s,
      instructions: [...(s.instructions || []), emptyInstruction()],
    }));

  const updateInstruction = (idx, patch) =>
    setForm((s) => {
      const list = [...(s.instructions || [])];
      list[idx] = { ...list[idx], ...patch };
      return { ...s, instructions: list };
    });

  const removeInstruction = (idx) =>
    setForm((s) => ({
      ...s,
      instructions: (s.instructions || []).filter((_, i) => i !== idx),
    }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors([]);
    setSuccessMsg("");
    try {
      const care = {
        description: form.careDescription || "",
        instructions: (form.instructions || []).map((inst) => ({
          text: inst?.text || "",
          iconKey: inst?.iconKey || "",
          iconUrl: String(inst?.iconUrl || "").trim(),
        })),
      };
      const body = {
        name: form.name.trim(),
        description: form.description.trim(),
        isActive: form.isActive,
        shortDescription: form.shortDescription.trim(),
        longDescription: form.longDescription.trim(),
        metaTitle: String(form.metaTitle || "").trim(),
        metaDescription: String(form.metaDescription || "").trim(),
        metaTags: parseMetaTagsStr(form.metaTagsStr),
        care,
      };
      if (isEditing) {
        await updateDesignerListingTemplate(editingId, body);
        setSuccessMsg("Template updated.");
      } else {
        await createDesignerListingTemplate(body);
        setSuccessMsg("Template created.");
      }
      await fetchRows();
      resetForm();
    } catch (err) {
      setErrors(extractBackendMessages(err));
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async (id) => {
    if (!id || !window.confirm("Delete this template?")) return;
    setDeletingId(id);
    setErrors([]);
    try {
      await deleteDesignerListingTemplate(id);
      setSuccessMsg("Template deleted.");
      await fetchRows();
    } catch (err) {
      setErrors(extractBackendMessages(err));
    } finally {
      setDeletingId("");
    }
  };

  const messages = (
    <>
      <ListError>{errors.join(" ")}</ListError>
      {successMsg ? <Alert tone="success" onDismiss={() => setSuccessMsg("")}>{successMsg}</Alert> : null}
    </>
  );

  if (showForm) {
    return (
      <div>
        <Crumbs title={isEditing ? "Edit template" : "New template"} detail={isEditing ? form.name : undefined} onBack={resetForm} />
        {messages}
        <form
              onSubmit={onSubmit}
              className="space-y-3"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-1">
                  <label className="mb-0.5 block text-xs font-medium text-gray-700">Name</label>
                  <input
                    className={fieldClass}
                    value={form.name}
                    onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="flex items-end sm:col-span-1">
                  <label className="inline-flex w-full cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-gray-800">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm((s) => ({ ...s, isActive: e.target.checked }))}
                    />
                    Active template
                  </label>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-0.5 block text-xs font-medium text-gray-700">Notes (optional)</label>
                  <input
                    className={fieldClass}
                    value={form.description}
                    onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                <div>
                  <label className="mb-0.5 block text-xs font-medium text-gray-700">Short description</label>
                  <input
                    className={fieldClass}
                    value={form.shortDescription}
                    onChange={(e) => setForm((s) => ({ ...s, shortDescription: e.target.value }))}
                  />
                </div>
                <div className="lg:row-span-2">
                  <label className="mb-0.5 block text-xs font-medium text-gray-700">Long description</label>
                  <textarea
                    className={`${fieldClass} min-h-[120px] w-full sm:min-h-[160px] lg:min-h-[220px]`}
                    rows={6}
                    value={form.longDescription}
                    onChange={(e) => setForm((s) => ({ ...s, longDescription: e.target.value }))}
                  />
                </div>
                <div className="lg:col-span-1">
                  <label className="mb-0.5 block text-xs font-medium text-gray-700">Care description</label>
                  <textarea
                    className={`${fieldClass} min-h-[72px] w-full sm:min-h-[88px]`}
                    rows={3}
                    value={form.careDescription}
                    onChange={(e) => setForm((s) => ({ ...s, careDescription: e.target.value }))}
                  />
                </div>
              </div>

              <div className="rounded-lg border border-gray-100 bg-gray-50/60 p-3">
                <p className="mb-2 text-xs font-semibold text-gray-800">SEO (optional)</p>
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                  <div className="lg:col-span-1">
                    <label className="mb-0.5 block text-xs font-medium text-gray-700">Meta title</label>
                    <input
                      className={fieldClass}
                      value={form.metaTitle}
                      onChange={(e) => setForm((s) => ({ ...s, metaTitle: e.target.value }))}
                      placeholder="Storefront / search title"
                    />
                  </div>
                  <div className="lg:col-span-1">
                    <label className="mb-0.5 block text-xs font-medium text-gray-700">Tags</label>
                    <input
                      className={fieldClass}
                      value={form.metaTagsStr}
                      onChange={(e) => setForm((s) => ({ ...s, metaTagsStr: e.target.value }))}
                      placeholder="Comma or semicolon separated"
                    />
                  </div>
                  <div className="lg:col-span-2">
                    <label className="mb-0.5 block text-xs font-medium text-gray-700">Meta description</label>
                    <textarea
                      className={`${fieldClass} min-h-[72px] w-full`}
                      rows={3}
                      value={form.metaDescription}
                      onChange={(e) => setForm((s) => ({ ...s, metaDescription: e.target.value }))}
                      placeholder="Optional meta description"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 border-t border-gray-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs font-semibold text-gray-800">Care instructions</span>
                <button
                  type="button"
                  onClick={addInstruction}
                  className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-medium text-brand-900 hover:bg-brand-100 sm:w-auto"
                >
                  <Plus size={14} /> Add line
                </button>
              </div>
              {(form.instructions || []).length === 0 ? (
                <p className="rounded-lg bg-gray-50 p-3 text-xs text-gray-600">
                  No instruction lines yet — add at least one for a useful template.
                </p>
              ) : (
                <div className="space-y-3">
                  {(form.instructions || []).map((inst, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-gray-200 bg-gray-50/90 p-3 shadow-sm"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-gray-800">Line {idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => removeInstruction(idx)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-rose-800"
                          aria-label="Remove line"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                        <div className="min-w-0 md:col-span-2">
                          <label className="mb-0.5 block text-[12px] text-gray-600">Text</label>
                          <input
                            className={fieldClass}
                            placeholder="Instruction text"
                            value={inst.text}
                            onChange={(e) => updateInstruction(idx, { text: e.target.value })}
                          />
                        </div>
                        <div className="min-w-0 md:col-span-2">
                          <label className="mb-0.5 block text-[12px] text-gray-600">Icon</label>
                          <select
                            className={fieldClass}
                            value={
                              CARE_ICON_OPTIONS.some((o) => o.iconKey === inst.iconKey) ? inst.iconKey : ""
                            }
                            onChange={(e) => {
                              const key = e.target.value;
                              const opt = CARE_ICON_OPTIONS.find((o) => o.iconKey === key);
                              updateInstruction(idx, {
                                iconKey: key,
                                iconUrl: opt ? String(opt.iconUrl || "") : "",
                              });
                            }}
                          >
                            <option value="">Optional — preset icon</option>
                            {CARE_ICON_OPTIONS.map((opt) => (
                              <option key={opt.iconKey} value={opt.iconKey}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="form-foot flex flex-wrap items-center justify-end gap-2">
                <button type="button" onClick={resetForm} disabled={saving} className={btnOutline}>Cancel</button>
                <button type="submit" disabled={saving} className={btnPrimary}>{saving ? "Saving…" : isEditing ? "Save" : "Create"}</button>
              </div>
            </form>
      </div>
    );
  }

  return (
    <div>
      <ListBar
        title="Listing text"
        search={{ value: search, placeholder: "Search templates", live: true, onSearch: (text) => { setSearch(text); setPage(1); } }}
      >
        <CreateButton onClick={openCreate}>Create template</CreateButton>
      </ListBar>
      {messages}
      <div className="list-table overflow-auto">
        <table className="w-full min-w-max text-left">
          <thead>
            <tr>
              <th>Name</th><th>Short description</th><th>Search title</th><th>Care lines</th><th>Status</th><th />
            </tr>
          </thead>
          <tbody className={`divide-y divide-line ${loading ? "opacity-60" : ""}`}>
            {rows.length ? (
              rows.map((row) => (
                <tr key={row._id}>
                  <td className="font-semibold text-ink">{row.name}</td>
                  <td className="max-w-sm"><span className="line-clamp-2">{row.shortDescription || "—"}</span></td>
                  <td className="max-w-xs"><span className="line-clamp-2">{row.metaTitle || "—"}</span></td>
                  <td className="tabular-nums">{row.care?.instructions?.length || 0}</td>
                  <td><OnOff on={row.isActive !== false} /></td>
                  <td>
                    <RowActions>
                      <EditAction onClick={() => openEdit(row)} />
                      <DeleteAction disabled={deletingId === row._id} onClick={() => onDelete(row._id)} />
                    </RowActions>
                  </td>
                </tr>
              ))
            ) : (
              <TableMessage columns={6} loading={loading}>No templates found.</TableMessage>
            )}
          </tbody>
        </table>
      </div>
      <PageBar page={page} limit={limit} total={pagination.total || 0} noun="templates" onPage={setPage} onLimit={(n) => { setLimit(n); setPage(1); }} loading={loading} />
    </div>
  );
};

export default DesignerListingTemplateManager;
