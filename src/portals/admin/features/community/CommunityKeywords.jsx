import { useState } from "react";
import toast from "react-hot-toast";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  createCommunityHashtag,
  deleteCommunityHashtag,
  listCommunityHashtags,
  updateCommunityHashtag,
} from "./communityApi";
import { btnIconDelete, btnIconEdit, btnPrimary, tableHeadClass } from "../../../../shared/ui/styles";
import { CheckField, Field, RecordForm } from "../../../../shared/ui/RecordForm";
import { apiMessage, communityRowId, extractCommunityList } from "./communityShared";
import { fieldClass, tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { ListBar, TableMessage } from "../../../../shared/ui/ListBar";
import { Status } from "./communityUi";
import { fetchEverything, useList } from "./communityHooks";

const EMPTY = { keyword: "", label: "", sortOrder: 1, isActive: true };
const ALL = {};
const keywordOf = (row) => row.keyword || row.tag || row.name || "";

const fetchList = async () => ({
  items: await fetchEverything(async (cursor) => {
    const res = await listCommunityHashtags({ limit: 200, ...(cursor ? { cursor } : {}) });
    return { items: extractCommunityList(res, ["hashtags", "keywords"]), nextCursor: (res?.data ?? res)?.nextCursor };
  }),
});

function KeywordForm({ row, onClose, onSaved }) {
  const id = row ? communityRowId(row) : "";
  const [form, setForm] = useState(row ? { keyword: keywordOf(row), label: row.label || "", sortOrder: row.sortOrder ?? 1, isActive: row.isActive !== false } : EMPTY);
  const [saving, setSaving] = useState(false);
  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const save = async () => {
    const body = { keyword: form.keyword.trim(), label: form.label.trim(), sortOrder: Number(form.sortOrder) || 0 };
    if (!body.keyword) {
      toast.error("Keyword is required");
      return;
    }
    setSaving(true);
    try {
      if (id) await updateCommunityHashtag(id, { label: body.label, sortOrder: body.sortOrder, isActive: form.isActive });
      else await createCommunityHashtag(body);
      toast.success(id ? "Keyword saved" : "Keyword created");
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
      title={id ? "Edit keyword" : "Create keyword"}
      detail={id ? keywordOf(row) : undefined}
      section="Keyword"
      hint="A button on the Explore screen of the app."
      isEdit={Boolean(id)}
      saving={saving}
      onClose={onClose}
      onSubmit={save}
    >
      <Field label="Keyword" required hint={id ? "Can't be changed. Delete it and create a new one instead." : "What the app searches for."}>
        <input className={fieldClass} value={form.keyword} onChange={set("keyword")} placeholder="summer vibes" disabled={Boolean(id)} required />
      </Field>
      <Field label="Label" hint="What customers see. Leave empty to show the keyword.">
        <input className={fieldClass} value={form.label} onChange={set("label")} />
      </Field>
      <Field label="Order" hint="Lower numbers come first.">
        <input type="number" min="0" className={fieldClass} value={form.sortOrder} onChange={set("sortOrder")} />
      </Field>
      {id ? <CheckField checked={form.isActive} onChange={(on) => setForm((prev) => ({ ...prev, isActive: on }))}>Show in the app</CheckField> : null}
    </RecordForm>
  );
}

export default function CommunityKeywords() {
  const list = useList(fetchList, ALL);
  const [form, setForm] = useState(null);
  const [q, setQ] = useState("");

  if (form) return <KeywordForm row={form.row} onClose={() => setForm(null)} onSaved={list.reload} />;

  const wanted = q.toLowerCase();
  const rows = list.items.filter((row) => `${keywordOf(row)} ${row.label || ""}`.toLowerCase().includes(wanted));
  const remove = async (row) => {
    if (!window.confirm(`Delete "${keywordOf(row)}"?`)) return;
    try {
      await deleteCommunityHashtag(communityRowId(row));
      toast.success("Keyword deleted");
      list.reload();
    } catch (err) {
      toast.error(apiMessage(err));
    }
  };

  return (
    <div className="text-stone-900">
      <ListBar title="Keywords" search={{ value: q, placeholder: "Search keywords", onSearch: setQ }}>
        <button type="button" className={btnPrimary} onClick={() => setForm({ row: null })}>
          <Plus className="h-3.5 w-3.5" aria-hidden /> Create
        </button>
      </ListBar>
      <div className={tableScrollShell}>
        <table className="w-full min-w-[560px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Keyword</th>
              <th className={thClass}>Label</th>
              <th className={thClass}>Order</th>
              <th className={thClass}>Status</th>
              <th className={thClass}><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {list.loading || !rows.length ? (
              <TableMessage columns={5} loading={list.loading}>{list.error || (q ? "No keywords match that search" : "No keywords yet")}</TableMessage>
            ) : rows.map((row) => (
              <tr key={communityRowId(row)} className="border-b border-border/70">
                <td className="font-medium text-stone-900">{keywordOf(row) || "—"}</td>
                <td>{row.label || "—"}</td>
                <td>{row.sortOrder ?? "—"}</td>
                <td><Status value={row.isActive === false ? "inactive" : "active"} /></td>
                <td>
                  <div className="flex justify-end gap-1">
                    <button type="button" className={btnIconEdit} title="Edit" aria-label="Edit" onClick={() => setForm({ row })}><Pencil size={13} /></button>
                    <button type="button" className={btnIconDelete} title="Delete" aria-label="Delete" onClick={() => remove(row)}><Trash2 size={13} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="list-foot flex items-center text-[12px] text-stone-500">{list.loading ? "" : `${rows.length} keywords`}</p>
    </div>
  );
}
