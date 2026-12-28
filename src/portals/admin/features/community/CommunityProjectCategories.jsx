import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { EyeOff, Pencil, Plus } from "lucide-react";
import {
  createCommunityProjectCategory,
  deleteCommunityProjectCategory,
  listCommunityProjectCategories,
  updateCommunityProjectCategory,
} from "./communityApi";
import { btnIconDelete, btnIconEdit, btnPrimary, tableHeadClass } from "../../../../shared/ui/styles";
import { CheckField, Field, RecordForm } from "../../../../shared/ui/RecordForm";
import { apiMessage, communityRowId, extractCommunityList } from "./communityShared";
import { fieldClass, tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { formatDateTime as fmtDate } from "../../../../shared/lib/formatDate";
import { ListBar, TableMessage } from "../../../../shared/ui/ListBar";
import { Status } from "./communityUi";
import { fetchEverything, useList, usePanelPath } from "./communityHooks";

const ALL = {};
const nameOf = (row) => row.name || row.label || "";

const fetchList = async () => ({
  items: await fetchEverything(async (cursor) => {
    const res = await listCommunityProjectCategories({ limit: 50, ...(cursor ? { cursor } : {}) });
    return { items: extractCommunityList(res, ["projectCategories"]), nextCursor: (res?.data ?? res)?.nextCursor };
  }),
});

function CategoryForm({ row, onClose, onSaved }) {
  const id = row ? communityRowId(row) : "";
  const [name, setName] = useState(row ? nameOf(row) : "");
  const [isActive, setIsActive] = useState(row?.isActive !== false);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!name.trim()) {
      toast.error("Category name is required");
      return;
    }
    setSaving(true);
    try {
      if (id) await updateCommunityProjectCategory(id, { name: name.trim(), isActive });
      else await createCommunityProjectCategory({ name: name.trim() });
      toast.success(id ? "Category saved" : "Category created");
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
      title={id ? "Edit category" : "Create category"}
      detail={id ? nameOf(row) : undefined}
      section="Project category"
      hint="People pick one when they submit a project."
      isEdit={Boolean(id)}
      saving={saving}
      onClose={onClose}
      onSubmit={save}
    >
      <Field label="Name" required>
        <input className={fieldClass} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} required />
      </Field>
      {id ? <CheckField checked={isActive} onChange={setIsActive}>Show in the app</CheckField> : null}
    </RecordForm>
  );
}

export default function CommunityProjectCategories() {
  const ap = usePanelPath();
  const list = useList(fetchList, ALL);
  const [form, setForm] = useState(null);
  const [q, setQ] = useState("");

  if (form) return <CategoryForm row={form.row} onClose={() => setForm(null)} onSaved={list.reload} />;

  const rows = list.items.filter((row) => nameOf(row).toLowerCase().includes(q.toLowerCase()));
  // The server never deletes a category, it only hides it.
  const hide = async (row) => {
    if (!window.confirm(`Hide "${nameOf(row)}" from new projects? Projects that already use it keep it.`)) return;
    try {
      await deleteCommunityProjectCategory(communityRowId(row));
      toast.success("Category hidden from the app");
      list.reload();
    } catch (err) {
      toast.error(apiMessage(err));
    }
  };

  return (
    <div className="text-stone-900">
      <ListBar title="Project categories" search={{ value: q, placeholder: "Search categories", onSearch: setQ }}>
        <button type="button" className={btnPrimary} onClick={() => setForm({ row: null })}>
          <Plus className="h-3.5 w-3.5" aria-hidden /> Create
        </button>
      </ListBar>
      <div className={tableScrollShell}>
        <table className="w-full min-w-[560px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Name</th>
              <th className={thClass}>Projects</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Created</th>
              <th className={thClass}><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {list.loading || !rows.length ? (
              <TableMessage columns={5} loading={list.loading}>{list.error || (q ? "No categories match that search" : "No categories yet")}</TableMessage>
            ) : rows.map((row) => (
              <tr key={communityRowId(row)} className="border-b border-border/70">
                <td className="font-medium text-stone-900">{nameOf(row) || "—"}</td>
                <td>
                  <Link className="text-brand-700 hover:underline" to={ap(`community/projects?status=all&category=${encodeURIComponent(nameOf(row))}`)}>
                    {row.usageCount ?? 0}
                  </Link>
                </td>
                <td><Status value={row.isActive === false ? "inactive" : "active"} /></td>
                <td className="whitespace-nowrap text-stone-600">{fmtDate(row.createdAt)}</td>
                <td>
                  <div className="flex justify-end gap-1">
                    <button type="button" className={btnIconEdit} title="Edit" aria-label="Edit" onClick={() => setForm({ row })}><Pencil size={13} /></button>
                    {row.isActive === false ? null : (
                      <button type="button" className={btnIconDelete} title="Hide from the app" aria-label="Hide from the app" onClick={() => hide(row)}><EyeOff size={13} /></button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="list-foot flex items-center text-[12px] text-stone-500">{list.loading ? "" : `${rows.length} categories`}</p>
    </div>
  );
}
