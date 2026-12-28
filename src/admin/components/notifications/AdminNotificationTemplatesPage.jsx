import { useState, useEffect, useCallback } from "react";
import { adminNotificationApi } from "../../services/notificationApi.js";
import { Plus, Pencil, Trash2 } from "lucide-react";
import {
  PageToolbar,
  Alert,
  LoadingBlock,
  EmptyBlock,
  PaginationBar,
  TableActionBtn,
  tableScrollShell,
  btnPrimary,
  fieldClass,
} from "./notificationsShared";
import { ListActions } from "../../ui/ListActions";
import { CheckField, Field, RecordForm } from "../../ui/RecordForm";

const PAGE_SIZE = 20;
const initialForm = { key: "", title: "", body: "", module: "", isActive: true };

export default function AdminNotificationTemplatesPage() {
  const [list, setList] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [submitting, setSubmitting] = useState(false);

  const loadPage = useCallback(async (pageNum = 1) => {
    setLoading(true);
    setError("");
    try {
      const data = await adminNotificationApi.listTemplates({
        page: pageNum,
        limit: PAGE_SIZE,
      });
      const items = data?.list ?? data?.data?.list ?? [];
      const tot = data?.total ?? data?.data?.total ?? 0;
      setList(Array.isArray(items) ? items : []);
      setTotal(tot);
      setPage(data?.page ?? data?.data?.page ?? pageNum);
    } catch (e) {
      setError(e?.message || "Failed to load templates");
      setList([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPage(1);
  }, [loadPage]);

  const openCreate = () => {
    setError("");
    setEditingId(null);
    setForm(initialForm);
    setModalOpen(true);
  };

  const openEdit = (t) => {
    setError("");
    setEditingId(t._id);
    setForm({
      key: t.key ?? "",
      title: t.title ?? "",
      body: t.body ?? "",
      module: t.module ?? "",
      isActive: t.isActive !== false,
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setError("");
    setModalOpen(false);
    setEditingId(null);
    setForm(initialForm);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setError("");
    try {
      if (editingId) {
        await adminNotificationApi.updateTemplate(editingId, {
          title: form.title,
          body: form.body,
          module: form.module || undefined,
          isActive: form.isActive,
        });
      } else {
        if (!form.key?.trim() || !form.title?.trim()) {
          setError("Key and title are required");
          setSubmitting(false);
          return;
        }
        await adminNotificationApi.createTemplate({
          key: form.key.trim(),
          title: form.title.trim(),
          body: form.body?.trim() ?? "",
          module: form.module?.trim() || undefined,
          isActive: form.isActive,
        });
      }
      closeModal();
      await loadPage(page);
    } catch (e) {
      setError(e?.message || "Failed to save template");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete "${row.key}"?`)) return;
    setSubmitting(true);
    setError("");
    try {
      await adminNotificationApi.deleteTemplate(row._id);
      await loadPage(list.length === 1 && page > 1 ? page - 1 : page);
    } catch (e) {
      setError(e?.message || "Failed to delete template");
    } finally {
      setSubmitting(false);
    }
  };

  if (modalOpen) {
    const set = (name, value) => setForm((f) => ({ ...f, [name]: value }));
    return (
      <RecordForm
        title={editingId ? "Edit template" : "Create template"}
        detail={editingId ? form.key : undefined}
        section="In-app message"
        hint="What customers see in the app's notification list."
        isEdit={Boolean(editingId)}
        saving={submitting}
        onClose={closeModal}
        onSubmit={handleSubmit}
      >
        {error ? <Alert>{error}</Alert> : null}
        <Field label="Key" required hint={editingId ? "The key can't be changed later." : "A unique name in capitals."}>
          <input
            type="text"
            value={form.key}
            onChange={(e) => set("key", e.target.value)}
            placeholder="OFFER_ALERT"
            className={`${fieldClass} font-mono`}
            disabled={Boolean(editingId)}
            required
          />
        </Field>
        <Field
          label="Title"
          required
          hint={"Names: {{userName}} (first name, “there” if missing), {{fullName}}, {{userName|Friend}} (your own fallback)."}
        >
          <input
            type="text"
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            placeholder="Hi {{userName}}, your order is confirmed"
            className={fieldClass}
            required
          />
        </Field>
        <Field label="Body">
          <textarea
            value={form.body}
            onChange={(e) => set("body", e.target.value)}
            placeholder="Your order {{orderId}} is confirmed."
            rows={4}
            className={fieldClass}
          />
        </Field>
        <Field label="Module">
          <input
            type="text"
            value={form.module}
            onChange={(e) => set("module", e.target.value)}
            placeholder="order, broadcast…"
            className={fieldClass}
          />
        </Field>
        <CheckField checked={form.isActive} onChange={(on) => set("isActive", on)}>
          Active
        </CheckField>
      </RecordForm>
    );
  }

  return (
    <div className="text-stone-900">
      <PageToolbar title="In-app templates">
        <ListActions>
          <button
            type="button"
            onClick={openCreate}
            className={btnPrimary}
          >
            <Plus className="h-3.5 w-3.5" />
            Create
          </button>
        </ListActions>
      </PageToolbar>

      {error ? <Alert>{error}</Alert> : null}

      {loading ? (
        <LoadingBlock />
      ) : list.length === 0 ? (
        <EmptyBlock message="No templates yet. Create one for in-app notifications (broadcast or custom events)." />
      ) : (
        <div className={tableScrollShell}>
          <table className="w-full min-w-[760px] text-left text-[12px]">
            <thead className="sticky top-0 z-10 border-b border-border bg-canvas-muted text-[12px] font-semibold uppercase tracking-wide text-stone-500">
              <tr>
                <th className="w-8 px-2 py-1.5">#</th>
                <th className="px-2 py-1.5">Key</th>
                <th className="px-2 py-1.5">Title</th>
                <th className="px-2 py-1.5">Module</th>
                <th className="px-2 py-1.5">Status</th>
                <th className="w-20 px-2 py-1.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {list.map((t, i) => (
                <tr key={t._id} className="hover:bg-brand-50/20">
                  <td className="px-2 py-1.5 text-stone-400">
                    {(page - 1) * PAGE_SIZE + i + 1}
                  </td>
                  <td className="px-2 py-1.5 font-mono text-stone-800">{t.key}</td>
                  <td className="px-2 py-1.5 text-stone-900">{t.title}</td>
                  <td className="px-2 py-1.5 text-stone-600">{t.module || "—"}</td>
                  <td className="px-2 py-1.5">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[12px] font-semibold ${
                        t.isActive !== false
                          ? "bg-success-bg text-success"
                          : "bg-canvas-muted text-stone-600"
                      }`}
                    >
                      {t.isActive !== false ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-2 py-1.5">
                    <div className="flex items-center gap-1">
                      <TableActionBtn onClick={() => openEdit(t)} title="Edit">
                        <Pencil className="h-3.5 w-3.5" />
                      </TableActionBtn>
                      <TableActionBtn
                        variant="delete"
                        onClick={() => handleDelete(t)}
                        disabled={submitting}
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </TableActionBtn>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PaginationBar
        page={page}
        totalPages={Math.ceil(total / PAGE_SIZE)}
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
