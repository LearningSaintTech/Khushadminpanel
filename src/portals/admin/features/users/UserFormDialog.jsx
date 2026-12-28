import Modal from "../../../../shared/ui/Modal";
import { labelClass } from "../../../../shared/ui/formParts";
import { btnOutline, btnPrimary, inputClass } from "./usersShared";

const checkClass = "h-4 w-4 rounded border-border text-brand-600 focus:ring-brand-100";

export function UserField({ label, children }) {
  return (
    <div>
      <div className={labelClass}>{label}</div>
      {children}
    </div>
  );
}

export function UserCheck({ checked, onChange, children }) {
  return (
    <label className="flex items-center gap-2 text-[12px] font-medium text-stone-800">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className={checkClass} />
      {children}
    </label>
  );
}

/**
 * Add / edit pop-up for real and fake users. `dialog` comes from useUserAdmin.
 * The three slots hold the fields only one kind of user has.
 */
export function UserFormDialog({ dialog, beforeGender, afterGender, extraChecks }) {
  const { open, close, editing, form, setForm, saving, error, save, noun } = dialog;
  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }));
  const wide = `${inputClass} w-full`;
  return (
    <Modal
      isOpen={open}
      onClose={close}
      title={editing ? `Edit ${noun}` : `Add ${noun}`}
      maxWidthClass="max-w-lg"
      footer={
        <>
          <button type="button" onClick={close} className={btnOutline}>
            Cancel
          </button>
          <button type="button" onClick={save} disabled={saving} className={btnPrimary}>
            {saving ? "Saving…" : "Save"}
          </button>
        </>
      }
    >
      {error ? (
        <p className="mb-2 rounded-lg border border-danger/30 bg-danger-bg px-2 py-1.5 text-[12px] text-danger">
          {error}
        </p>
      ) : null}
      <div className="space-y-2">
        <UserField label="Name">
          <input className={wide} placeholder="Name *" value={form.name} onChange={(e) => set("name", e.target.value)} />
        </UserField>
        <div className="grid grid-cols-3 gap-2">
          <UserField label="Code">
            <input
              className={wide}
              placeholder="+91"
              value={form.countryCode}
              onChange={(e) => set("countryCode", e.target.value)}
            />
          </UserField>
          <div className="col-span-2">
            <UserField label="Phone">
              <input
                className={wide}
                placeholder="Phone *"
                value={form.phoneNumber}
                onChange={(e) => set("phoneNumber", e.target.value)}
              />
            </UserField>
          </div>
        </div>
        {beforeGender}
        <UserField label="Gender">
          <select className={wide} value={form.gender} onChange={(e) => set("gender", e.target.value)}>
            <option value="">(optional)</option>
            <option value="f">Female</option>
            <option value="m">Male</option>
          </select>
        </UserField>
        {afterGender}
        <div className="flex flex-col gap-3 border-t border-border pt-2 sm:flex-row sm:items-center sm:gap-6">
          <UserCheck checked={form.isActive} onChange={(on) => set("isActive", on)}>
            Active account
          </UserCheck>
          {extraChecks}
        </div>
      </div>
    </Modal>
  );
}
