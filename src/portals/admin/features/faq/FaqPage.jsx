import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { Loader2, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { createFaq, deleteFaq, getAllFaqs, updateFaq } from "./faqApi";
import { ListActions } from "../../../../shared/ui/ListActions";
import { CheckField, Field, RecordForm } from "../../../../shared/ui/RecordForm";
import { btnIconDelete, btnIconEdit, btnOutline, btnPrimary, tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { inputClass } from "../wallet/walletShared";
import { apiErrorText as errorText } from "../../../../shared/api/errorText";

// The server pages this list; there are far fewer questions than this, so one call gets them all.
const ALL = 1000;

function FaqForm({ faq, nextOrder, topics, onClose, onSaved }) {
  const [values, setValues] = useState({
    question: faq?.question || "",
    answer: faq?.answer || "",
    topic: faq?.topic || "",
    order: faq?.order || nextOrder,
    isActive: faq?.isActive ?? true,
  });
  const [saving, setSaving] = useState(false);
  const set = (name, value) => setValues((prev) => ({ ...prev, [name]: value }));

  const save = async () => {
    setSaving(true);
    try {
      const data = { ...values, order: Number(values.order) };
      if (faq) await updateFaq(faq._id, data);
      else await createFaq(data);
      toast.success(faq ? "Question saved" : "Question created");
      onSaved();
    } catch (error) {
      toast.error(errorText(error, "Could not save the question"));
      setSaving(false);
    }
  };

  return (
    <RecordForm
      title={faq ? "Edit question" : "Create question"}
      detail={faq?.question}
      section="Question"
      hint="Shown in the help section of the website and app."
      isEdit={Boolean(faq)}
      saving={saving}
      onClose={onClose}
      onSubmit={save}
    >
      <Field label="Question" required>
        <input
          type="text"
          value={values.question}
          onChange={(e) => set("question", e.target.value)}
          className={`${inputClass} w-full`}
          placeholder="How do I track my order?"
          required
        />
      </Field>
      <Field label="Answer" required>
        <textarea
          value={values.answer}
          onChange={(e) => set("answer", e.target.value)}
          rows={5}
          className={`${inputClass} w-full resize-y`}
          placeholder="You can track your order from My Orders…"
          required
        />
      </Field>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <Field label="Topic" hint="Pick one or type a new one.">
          <input
            type="text"
            list="faq-topics"
            value={values.topic}
            onChange={(e) => set("topic", e.target.value)}
            className={`${inputClass} w-full`}
            placeholder="Orders, Shipping…"
          />
          <datalist id="faq-topics">
            {topics.map((topic) => (
              <option key={topic} value={topic} />
            ))}
          </datalist>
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
      </div>
      <CheckField checked={values.isActive} onChange={(on) => set("isActive", on)}>
        Active (customers can see it)
      </CheckField>
    </RecordForm>
  );
}

export default function Faq() {
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [topic, setTopic] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  // null = the list, {} = a new question, { faq } = editing that one
  const [form, setForm] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await getAllFaqs(1, ALL);
      const list = response?.data?.faqs || response?.data?.data?.faqs || response?.data;
      setFaqs(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(errorText(err, "Could not load the questions. Try Refresh."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const topics = useMemo(() => [...new Set(faqs.map((f) => f.topic).filter(Boolean))].sort(), [faqs]);
  const nextOrder = useMemo(() => Math.max(0, ...faqs.map((f) => Number(f.order) || 0)) + 1, [faqs]);
  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return faqs.filter(
      (f) =>
        (!topic || f.topic === topic) && (!term || `${f.question} ${f.answer}`.toLowerCase().includes(term)),
    );
  }, [faqs, topic, search]);

  const remove = async (faq) => {
    if (!window.confirm(`Delete "${faq.question}"?`)) return;
    setDeletingId(faq._id);
    try {
      await deleteFaq(faq._id);
      toast.success("Question deleted");
      load();
    } catch (err) {
      toast.error(errorText(err, "Could not delete the question"));
    } finally {
      setDeletingId(null);
    }
  };

  if (form) {
    return (
      <FaqForm
        faq={form.faq}
        nextOrder={nextOrder}
        topics={topics}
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
        <h1 className="shrink-0">FAQ</h1>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search questions…"
          aria-label="Search questions"
          className={`${inputClass} w-[200px]`}
        />
        <select value={topic} onChange={(e) => setTopic(e.target.value)} className={inputClass} aria-label="Topic">
          <option value="">All topics</option>
          {topics.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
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
              <th className={thClass}>Question</th>
              <th className={thClass}>Topic</th>
              <th className={thClass}>Status</th>
              <th className={`${thClass} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.length ? (
              rows.map((faq) => (
                <tr key={faq._id}>
                  <td className="font-semibold tabular-nums">{faq.order ?? "—"}</td>
                  <td>
                    <p className="font-medium text-stone-900">{faq.question}</p>
                    <p className="line-clamp-1 text-[12px] text-stone-500" title={faq.answer}>
                      {faq.answer}
                    </p>
                  </td>
                  <td className="whitespace-nowrap text-stone-700">{faq.topic || "—"}</td>
                  <td>
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[12px] font-semibold ${
                        faq.isActive ? "bg-success-bg text-success" : "bg-canvas-muted text-stone-600"
                      }`}
                    >
                      {faq.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="text-right whitespace-nowrap">
                    <span className="inline-flex gap-1">
                      <button type="button" onClick={() => setForm({ faq })} className={btnIconEdit} title="Edit" aria-label={`Edit ${faq.question}`}>
                        <Pencil size={13} />
                      </button>
                      <button type="button" onClick={() => remove(faq)} disabled={deletingId === faq._id} className={btnIconDelete} title="Delete" aria-label={`Delete ${faq.question}`}>
                        {deletingId === faq._id ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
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
                    : error || (faqs.length ? "No questions match." : "No questions yet. Use Create to add the first one.")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="list-foot flex items-center">
        <p className="text-[12px] text-stone-500">{faqs.length ? `Showing ${rows.length} of ${faqs.length} questions` : ""}</p>
      </div>
    </div>
  );
}
