import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { EyeOff, Pencil, Plus } from "lucide-react";
import {
  createCommunitySource,
  disableCommunitySource,
  listCommunitySources,
  updateCommunitySource,
} from "./communityApi";
import { PaginationBar } from "../notifications/notificationsShared";
import { btnIconDelete, btnIconEdit, btnPrimary, tableHeadClass } from "../../../../shared/ui/styles";
import { CheckField, Field, RecordForm } from "../../../../shared/ui/RecordForm";
import { apiMessage, communityPageMeta, communityRowId } from "./communityShared";
import { fieldClass, tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { ListBar, TableMessage } from "../../../../shared/ui/ListBar";
import { Status } from "./communityUi";
import { useList, usePanelPath, useUrlFilters } from "./communityHooks";

const PAGE_SIZE = 20;
const fetchList = async (query) => communityPageMeta(await listCommunitySources(query));

function SourceForm({ row, onClose, onSaved }) {
  const id = row ? communityRowId(row) : "";
  const [form, setForm] = useState({ name: row?.name || "", description: row?.description || "", isActive: row?.isActive !== false });
  const [saving, setSaving] = useState(false);
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const save = async () => {
    const body = { name: form.name.trim(), description: form.description.trim() };
    if (!body.name) {
      toast.error("Name is required");
      return;
    }
    setSaving(true);
    try {
      if (id) await updateCommunitySource(id, { ...body, isActive: form.isActive });
      else await createCommunitySource(body);
      toast.success(id ? "Source saved" : "Source created");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(apiMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <RecordForm
      title={id ? "Edit source" : "Create source"}
      detail={id ? row.name : undefined}
      section="Source"
      hint="People pick one source when they publish a post."
      isEdit={Boolean(id)}
      saving={saving}
      onClose={onClose}
      onSubmit={save}
    >
      <Field label="Name" required>
        <input className={fieldClass} value={form.name} onChange={(e) => set("name", e.target.value)} required />
      </Field>
      <Field label="Description">
        <textarea className={fieldClass} rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} />
      </Field>
      {id ? <CheckField checked={form.isActive} onChange={(on) => set("isActive", on)}>Show in the app</CheckField> : null}
    </RecordForm>
  );
}

export default function CommunitySources() {
  const ap = usePanelPath();
  const url = useUrlFilters();
  const q = url.get("q");
  const list = useList(fetchList, { page: url.page, limit: PAGE_SIZE, ...(q ? { q } : {}) });
  const [form, setForm] = useState(null);

  if (form) return <SourceForm row={form.row} onClose={() => setForm(null)} onSaved={list.reload} />;

  const disable = async (row) => {
    if (!window.confirm(`Hide "${row.name}" from new posts? Posts that already use it keep it.`)) return;
    try {
      await disableCommunitySource(communityRowId(row));
      toast.success("Source hidden from the app");
      list.reload();
    } catch (err) {
      toast.error(apiMessage(err));
    }
  };

  return (
    <div className="text-stone-900">
      <ListBar
        title="Sources"
        search={{ value: q, placeholder: "Search sources", onSearch: (next) => (next === q ? list.reload() : url.apply({ q: next })) }}
      >
        <button type="button" className={btnPrimary} onClick={() => setForm({ row: null })}>
          <Plus className="h-3.5 w-3.5" aria-hidden /> Create
        </button>
      </ListBar>
      <div className={tableScrollShell}>
        <table className="w-full min-w-[620px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Source</th>
              <th className={thClass}>Description</th>
              <th className={thClass}>Posts</th>
              <th className={thClass}>Status</th>
              <th className={thClass}><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {list.loading || !list.items.length ? (
              <TableMessage columns={5} loading={list.loading}>{list.error || (q ? "No sources match that search" : "No sources yet")}</TableMessage>
            ) : list.items.map((row) => (
              <tr key={communityRowId(row)} className="border-b border-border/70">
                <td className="font-medium text-stone-900">{row.name}</td>
                <td className="max-w-[24rem] truncate text-stone-600">{row.description || "—"}</td>
                <td>
                  <Link className="text-brand-700 hover:underline" to={ap(`community/content?sourceId=${communityRowId(row)}`)}>{row.contentCount ?? 0}</Link>
                </td>
                <td><Status value={row.isActive ? "active" : "inactive"} /></td>
                <td>
                  <div className="flex justify-end gap-1">
                    <button type="button" className={btnIconEdit} title="Edit" aria-label="Edit" onClick={() => setForm({ row })}><Pencil size={13} /></button>
                    {row.isActive ? (
                      <button type="button" className={btnIconDelete} title="Hide from the app" aria-label="Hide from the app" onClick={() => disable(row)}><EyeOff size={13} /></button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <PaginationBar
        page={url.page}
        totalPages={list.totalPages}
        total={list.total}
        shown={list.items.length}
        pageSize={PAGE_SIZE}
        noun="sources"
        disabled={list.loading}
        onPage={url.setPage}
      />
    </div>
  );
}
