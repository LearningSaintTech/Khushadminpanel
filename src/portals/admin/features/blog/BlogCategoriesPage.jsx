import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Loader2, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import {
  createBlogCategory,
  deleteBlogCategory,
  getAllBlogCategories,
  toggleBlogCategoryStatus,
  updateBlogCategory,
} from "./blogCategoryApi";
import { ListActions } from "../../../../shared/ui/ListActions";
import { CheckField, Field, RecordForm } from "../../../../shared/ui/RecordForm";
import { btnIconDelete, btnIconEdit, btnOutline, btnPrimary, tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { inputClass } from "../wallet/walletShared";
import { apiErrorText as errorText } from "../../../../shared/api/errorText";

// The server pages this list; there are far fewer categories than this, so one call gets them all.
const ALL = 1000;

function CategoryForm({ category, nextOrder, onClose, onSaved }) {
  const [values, setValues] = useState({
    name: category?.name || "",
    slug: category?.slug || "",
    description: category?.description || "",
    order: category?.order || nextOrder,
    isActive: category?.isActive ?? true,
  });
  const [saving, setSaving] = useState(false);
  const set = (name, value) => setValues((prev) => ({ ...prev, [name]: value }));

  const save = async () => {
    setSaving(true);
    try {
      const data = { ...values, order: Number(values.order) };
      if (category) await updateBlogCategory(category.id, data);
      else await createBlogCategory(data);
      toast.success(category ? "Category saved" : "Category created");
      onSaved();
    } catch (error) {
      toast.error(errorText(error, "Could not save the category"));
      setSaving(false);
    }
  };

  return (
    <RecordForm
      title={category ? "Edit category" : "Create category"}
      detail={category?.name}
      section="Category"
      hint="Every blog post belongs to an active category."
      isEdit={Boolean(category)}
      saving={saving}
      onClose={onClose}
      onSubmit={save}
    >
      <div className="grid gap-2.5 sm:grid-cols-2">
        <Field label="Name" required>
          <input
            type="text"
            value={values.name}
            onChange={(e) => set("name", e.target.value)}
            className={`${inputClass} w-full`}
            required
          />
        </Field>
        <Field label="Web address name" hint="Leave empty to make it from the name.">
          <input
            type="text"
            value={values.slug}
            onChange={(e) => set("slug", e.target.value)}
            className={`${inputClass} w-full`}
            placeholder="fabric-care"
          />
        </Field>
      </div>
      <Field label="Description">
        <textarea
          value={values.description}
          onChange={(e) => set("description", e.target.value)}
          rows={3}
          className={`${inputClass} w-full resize-y`}
        />
      </Field>
      <Field label="Order" required hint="Lower numbers come first. Each number can be used once.">
        <input
          type="number"
          min="1"
          step="1"
          value={values.order}
          onChange={(e) => set("order", e.target.value)}
          className={`${inputClass} w-28`}
          required
        />
      </Field>
      <CheckField checked={values.isActive} onChange={(on) => set("isActive", on)}>
        Active (can be used for new posts)
      </CheckField>
    </RecordForm>
  );
}

export default function BlogCategory() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busyId, setBusyId] = useState(null);
  // null = the list, {} = a new category, { category } = editing that one
  const [form, setForm] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await getAllBlogCategories(1, ALL);
      const list = (response?.data?.data || response?.data)?.categories;
      setCategories(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(errorText(err, "Could not load the categories. Try Refresh."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const nextOrder = useMemo(() => Math.max(0, ...categories.map((c) => Number(c.order) || 0)) + 1, [categories]);
  const rows = status ? categories.filter((c) => String(Boolean(c.isActive)) === status) : categories;

  const run = async (category, action, done, failed) => {
    setBusyId(category.id);
    try {
      await action();
      toast.success(done);
      load();
    } catch (err) {
      toast.error(errorText(err, failed));
    } finally {
      setBusyId(null);
    }
  };
  const toggle = (category) =>
    run(
      category,
      () => toggleBlogCategoryStatus(category.id, !category.isActive),
      category.isActive ? "Category turned off" : "Category turned on",
      "Could not change the status",
    );
  const remove = (category) => {
    if (!window.confirm(`Delete "${category.name}"?`)) return;
    run(category, () => deleteBlogCategory(category.id), "Category deleted", "Could not delete the category");
  };

  if (form) {
    return (
      <CategoryForm
        category={form.category}
        nextOrder={nextOrder}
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
        <h1 className="shrink-0">Blog categories</h1>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass} aria-label="Status">
          <option value="">All statuses</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
        <ListActions>
          <button type="button" onClick={load} disabled={loading} className={btnOutline}>
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden />
            Refresh
          </button>
          <button type="button" onClick={() => setForm({})} disabled={loading || Boolean(error)} className={btnPrimary}>
            <Plus className="h-3.5 w-3.5" aria-hidden />
            Create
          </button>
        </ListActions>
      </div>

      <div className={tableScrollShell}>
        <table className="w-full min-w-[640px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={`${thClass} w-16`}>Order</th>
              <th className={thClass}>Name</th>
              <th className={thClass}>Web address</th>
              <th className={thClass}>Status</th>
              <th className={`${thClass} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.length ? (
              rows.map((category) => (
                <tr key={category.id}>
                  <td className="font-semibold tabular-nums">{category.order}</td>
                  <td className="font-medium text-stone-900">{category.name}</td>
                  <td className="text-stone-600">/{category.slug}</td>
                  <td>
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[12px] font-semibold ${
                        category.isActive ? "bg-success-bg text-success" : "bg-canvas-muted text-stone-600"
                      }`}
                    >
                      {category.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="text-right whitespace-nowrap">
                    <span className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => toggle(category)} disabled={busyId === category.id} className={`${btnOutline} h-7 !py-0`}>
                        {category.isActive ? "Turn off" : "Turn on"}
                      </button>
                      <button type="button" onClick={() => setForm({ category })} className={btnIconEdit} title="Edit" aria-label={`Edit ${category.name}`}>
                        <Pencil size={13} />
                      </button>
                      <button type="button" onClick={() => remove(category)} disabled={busyId === category.id} className={btnIconDelete} title="Delete" aria-label={`Delete ${category.name}`}>
                        {busyId === category.id ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                      </button>
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className={`py-12 text-center ${error ? "text-danger" : "text-stone-500"}`}>
                  {loading
                    ? "Loading…"
                    : error || (categories.length ? "No categories match." : "No categories yet. Use Create to add the first one.")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="list-foot flex items-center">
        <p className="text-[12px] text-stone-500">
          {categories.length ? `Showing ${rows.length} of ${categories.length} categories` : ""}
        </p>
      </div>
    </div>
  );
}
