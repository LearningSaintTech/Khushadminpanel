import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createMarqueHeading,
  deleteMarqueHeading,
  getAllMarqueHeadings,
  updateMarqueHeadingItem,
  updateMarqueHeadingOrder,
} from "./marqueeApi";
import { ListActions } from "../../../../shared/ui/ListActions";
import { Field, RecordForm } from "../../../../shared/ui/RecordForm";
import { btnIconDelete, btnIconEdit, btnOutline, btnPrimary, tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { inputClass } from "../wallet/walletShared";
import { apiErrorText as errorText } from "../../../../shared/api/errorText";
import { Image as ImageIcon, Loader2, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

function IconBox({ src }) {
  return src ? (
    <img src={src} alt="" className="h-8 w-8 rounded-lg border border-border object-cover" />
  ) : (
    <span className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-canvas-muted">
      <ImageIcon className="h-3.5 w-3.5 text-stone-400" aria-hidden />
    </span>
  );
}

/** Create one marquee line, or edit the line in `row`. */
function MarqueForm({ row, onClose, onSaved }) {
  const [order, setOrder] = useState(String(row?.order ?? ""));
  const [text, setText] = useState(row?.headingItem?.text ?? "");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(row?.headingItem?.icon || "");
  const [saving, setSaving] = useState(false);

  const pickIcon = (event) => {
    const picked = event.target.files?.[0];
    if (!picked) return;
    if (file) URL.revokeObjectURL(preview);
    setFile(picked);
    setPreview(URL.createObjectURL(picked));
  };

  const save = async () => {
    setSaving(true);
    try {
      const data = new FormData();
      if (row) {
        // The order belongs to the whole group and is saved on its own.
        if (String(row.order ?? "") !== order) await updateMarqueHeadingOrder(row.groupId, Number(order));
        data.append("text", text.trim());
        if (file) data.append("icon", file);
        await updateMarqueHeadingItem(row.groupId, row.headingIndex, data);
        toast.success("Heading saved");
      } else {
        data.append("order", order);
        data.append("headings", JSON.stringify([{ text: text.trim() }]));
        if (file) data.append("icons", file);
        await createMarqueHeading(data);
        toast.success("Heading created");
      }
      onSaved();
    } catch (error) {
      toast.error(errorText(error, "Could not save the heading"));
      setSaving(false);
    }
  };

  return (
    <RecordForm
      title={row ? "Edit heading" : "Create heading"}
      detail={row?.headingItem?.text}
      section="Heading"
      hint="A line of the moving text on the website and app."
      isEdit={Boolean(row)}
      saving={saving}
      onClose={onClose}
      onSubmit={save}
    >
      <Field label="Heading text" required>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Free shipping on orders above ₹999"
          required
          className={`${inputClass} w-full`}
        />
      </Field>
      <Field
        label="Order"
        required
        hint={
          row?.groupSize > 1
            ? `Shared by the ${row.groupSize} lines in this group. Lower numbers come first.`
            : "Lower numbers come first. Each number can be used once."
        }
      >
        <input
          type="number"
          min="1"
          step="1"
          value={order}
          onChange={(e) => setOrder(e.target.value)}
          placeholder="1"
          required
          className={`${inputClass} w-28`}
        />
      </Field>
      <Field label="Icon (optional)">
        <span className="flex items-center gap-2">
          <IconBox src={preview} />
          <input
            type="file"
            accept="image/*"
            onChange={pickIcon}
            className="block min-w-0 flex-1 text-[12px] text-stone-600 file:mr-2 file:rounded-lg file:border-0 file:bg-brand-50 file:px-2.5 file:py-1 file:text-[12px] file:font-semibold file:text-brand-700 hover:file:bg-brand-100"
          />
        </span>
      </Field>
    </RecordForm>
  );
}

export default function Marque() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [sort, setSort] = useState("");
  // null = the list, {} = a new heading, { row } = editing that line
  const [form, setForm] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await getAllMarqueHeadings();
      setGroups(response?.data?.headings || []);
    } catch (err) {
      setError(errorText(err, "Could not load the headings. Try Refresh."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const rows = useMemo(() => {
    const direction = sort === "desc" ? -1 : 1;
    const ordered = sort
      ? [...groups].sort((a, b) => direction * (Number(a.order || 0) - Number(b.order || 0)))
      : groups;
    return ordered.flatMap((group) => {
      const items = group.headings?.length ? group.headings : [null];
      return items.map((headingItem, headingIndex) => ({
        groupId: group._id,
        order: group.order,
        headingItem,
        headingIndex,
        groupSize: items.length,
      }));
    });
  }, [groups, sort]);

  const remove = async (row) => {
    const what = row.groupSize > 1 ? `all ${row.groupSize} lines of this group` : "this heading";
    if (!window.confirm(`Delete ${what}?`)) return;
    setDeletingId(row.groupId);
    try {
      await deleteMarqueHeading(row.groupId);
      toast.success("Deleted");
      load();
    } catch (err) {
      toast.error(errorText(err, "Could not delete the heading"));
    } finally {
      setDeletingId(null);
    }
  };

  if (form) {
    return (
      <MarqueForm
        row={form.row}
        onClose={() => setForm(null)}
        onSaved={() => {
          setForm(null);
          load();
        }}
      />
    );
  }

  return (
    <div className="text-stone-900">
      <div className="list-bar flex flex-wrap items-center gap-2">
        <h1 className="shrink-0">Marquee headings</h1>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className={inputClass} aria-label="Sort by order">
          <option value="">Default order</option>
          <option value="asc">Order: low to high</option>
          <option value="desc">Order: high to low</option>
        </select>
        <ListActions>
          <button type="button" onClick={load} disabled={loading} className={btnOutline}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden />
            Refresh
          </button>
          <button type="button" onClick={() => setForm({})} className={btnPrimary}>
            <Plus className="h-3.5 w-3.5" aria-hidden />
            Create
          </button>
        </ListActions>
      </div>

      <div className={tableScrollShell}>
        <table className="w-full min-w-[520px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={`${thClass} w-16`}>Order</th>
              <th className={`${thClass} w-14`}>Icon</th>
              <th className={thClass}>Text</th>
              <th className={`${thClass} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.length ? (
              rows.map((row) => {
                const first = row.headingIndex === 0;
                return (
                  <tr key={`${row.groupId}-${row.headingIndex}`}>
                    <td className="font-semibold tabular-nums">{first ? (row.order ?? "—") : ""}</td>
                    <td>
                      <IconBox src={row.headingItem?.icon} />
                    </td>
                    <td className="font-medium text-stone-900">
                      {row.headingItem?.text || "—"}
                      {first && row.groupSize > 1 ? (
                        <span className="ml-2 font-normal text-stone-500">{row.groupSize} lines in this group</span>
                      ) : null}
                    </td>
                    <td className="text-right whitespace-nowrap">
                      <span className="inline-flex gap-1">
                        {row.headingItem ? (
                          <button type="button" onClick={() => setForm({ row })} className={btnIconEdit} title="Edit" aria-label={`Edit ${row.headingItem.text}`}>
                            <Pencil size={13} />
                          </button>
                        ) : null}
                        {first ? (
                          <button
                            type="button"
                            onClick={() => remove(row)}
                            disabled={deletingId === row.groupId}
                            className={btnIconDelete}
                            title={row.groupSize > 1 ? "Delete group" : "Delete"}
                            aria-label={row.groupSize > 1 ? "Delete group" : "Delete heading"}
                          >
                            {deletingId === row.groupId ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                          </button>
                        ) : (
                          <span className="w-7" aria-hidden />
                        )}
                      </span>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={4} className={`py-12 text-center ${error ? "text-danger" : "text-stone-500"}`}>
                  {loading ? "Loading…" : error || "No marquee headings yet. Use Create to add the first one."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="list-foot flex items-center">
        <p className="text-[12px] text-stone-500">
          {rows.length ? `${rows.length} lines in ${groups.length} groups` : ""}
        </p>
      </div>
    </div>
  );
}
