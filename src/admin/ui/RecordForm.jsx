import { Loader2, Plus, Save } from "lucide-react";
import { btnOutline, btnPrimary } from "../components/Section/sectionShared";
import { Crumbs } from "./Crumbs";

/** A label with its field and an optional hint below. */
export function Field({ label, required, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-semibold text-stone-700">
        {label}
        {required ? <span className="text-danger"> *</span> : null}
      </span>
      {children}
      {hint ? <span className="mt-1 block text-[12px] text-stone-500">{hint}</span> : null}
    </label>
  );
}

/** A tick box with its text beside it. */
export function CheckField({ checked, onChange, children }) {
  return (
    <label className="flex w-fit cursor-pointer items-center gap-2 text-[13px] text-stone-800">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-border accent-brand-600"
      />
      {children}
    </label>
  );
}

/** The page to create or edit one small record: trail on top, one card, Cancel and Save at the bottom. */
export function RecordForm({ title, detail, section, hint, isEdit, saving, onClose, onSubmit, children }) {
  return (
    <div className="text-stone-900">
      <Crumbs title={title} detail={detail} onBack={onClose} />
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <section>
          <div className="box-head">
            <h2 className="text-xs font-semibold text-stone-900">{section}</h2>
            {hint ? <p className="mt-0.5 text-[12px] text-stone-500">{hint}</p> : null}
          </div>
          <div className="space-y-2.5">{children}</div>
        </section>
        <div className="form-foot flex flex-wrap items-center justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className={btnOutline}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={btnPrimary}>
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
            ) : isEdit ? (
              <Save className="h-3.5 w-3.5" aria-hidden />
            ) : (
              <Plus className="h-3.5 w-3.5" aria-hidden />
            )}
            {isEdit ? "Save" : "Create"}
          </button>
        </div>
      </form>
    </div>
  );
}
