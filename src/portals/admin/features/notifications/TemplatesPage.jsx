import { useState, useEffect, useCallback } from "react";
import { PageToolbar, Alert, LoadingBlock, EmptyBlock, PaginationBar, TableActionBtn } from "./notificationsShared";
import { tableScrollShell, fieldClass } from "../../../../shared/lib/classNames";
import { btnPrimary } from "../../../../shared/ui/styles";
import { ListActions } from "../../../../shared/ui/ListActions";
import { CheckField, Field, RecordForm } from "../../../../shared/ui/RecordForm";
import { Plus, Pencil, Trash2 } from "lucide-react";

const PAGE_SIZE = 20;

const readForm = (fields, row) => ({
  key: row?.key ?? "",
  ...Object.fromEntries(fields.map((name) => [name, row?.[name] ?? ""])),
  isActive: row?.isActive !== false,
});

/**
 * List, create, edit and delete message templates.
 * `config`: api { list, create, update, remove }, fields (besides key and status; the first is the title),
 * toCreate / toUpdate (form to request), columns, renderFields(form, set) and the wording.
 */
export function TemplatesPage({ config }) {
  const { api, fields, columns, renderFields, toCreate, toUpdate, text } = config;
  const initialForm = readForm(fields);
  const [list, setList] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => readForm(fields));
  const [submitting, setSubmitting] = useState(false);

  const loadPage = useCallback(async (pageNum = 1) => {
    setLoading(true);
    setError("");
    try {
      const data = await api.list({
        page: pageNum,
        limit: PAGE_SIZE,
      });
      const items = data?.list ?? data?.data?.list ?? [];
      const tot = data?.total ?? data?.data?.total ?? 0;
      setList(Array.isArray(items) ? items : []);
      setTotal(tot);
      setPage(data?.page ?? data?.data?.page ?? pageNum);
    } catch (e) {
      setError(e?.message || text.loadFailed);
      setList([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [api, text]);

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
    setForm(readForm(fields, t));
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
        await api.update(editingId, { ...toUpdate(form), isActive: form.isActive });
      } else {
        if (!form.key?.trim() || !form[fields[0]]?.trim()) {
          setError(`Key and ${fields[0]} are required`);
          setSubmitting(false);
          return;
        }
        await api.create({ key: form.key.trim(), ...toCreate(form), isActive: form.isActive });
      }
      closeModal();
      await loadPage(page);
    } catch (e) {
      setError(e?.message || text.saveFailed);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete "${row.key}"?`)) return;
    setSubmitting(true);
    setError("");
    try {
      await api.remove(row._id);
      await loadPage(list.length === 1 && page > 1 ? page - 1 : page);
    } catch (e) {
      setError(e?.message || text.deleteFailed);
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
        section={text.section}
        hint={text.formHint}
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
            placeholder={text.keyExample}
            className={`${fieldClass} font-mono`}
            disabled={Boolean(editingId)}
            required
          />
        </Field>
        {renderFields(form, set)}
        <CheckField checked={form.isActive} onChange={(on) => set("isActive", on)}>
          Active
        </CheckField>
      </RecordForm>
    );
  }

  return (
    <div className="text-stone-900">
      <PageToolbar title={text.title}>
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
        <EmptyBlock message={text.empty} />
      ) : (
        <div className={tableScrollShell}>
          <table className="w-full min-w-[760px] text-left text-[12px]">
            <thead className="sticky top-0 z-10 border-b border-border bg-canvas-muted text-[12px] font-semibold uppercase tracking-wide text-stone-500">
              <tr>
                <th className="w-8 px-2 py-1.5">#</th>
                <th className="px-2 py-1.5">Key</th>
                {columns.map((c) => (
                  <th key={c.label} className="px-2 py-1.5">{c.label}</th>
                ))}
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
                  {columns.map((c) => (
                    <td key={c.label} className={c.className}>{c.value(t)}</td>
                  ))}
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
