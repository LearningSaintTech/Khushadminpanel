import { adminNotificationApi } from "../../../../shared/api/notificationApi.js";
import { Field } from "../../../../shared/ui/RecordForm";
import { fieldClass } from "../../../../shared/lib/classNames";
import { TemplatesPage } from "./TemplatesPage";

const CONFIG = {
  api: {
    list: (params) => adminNotificationApi.listEmailTemplates(params),
    create: (body) => adminNotificationApi.createEmailTemplate(body),
    update: (id, body) => adminNotificationApi.updateEmailTemplate(id, body),
    remove: (id) => adminNotificationApi.deleteEmailTemplate(id),
  },
  fields: ["subject", "html", "text"],
  toCreate: (form) => ({ subject: form.subject.trim(), html: form.html?.trim() ?? "", text: form.text?.trim() ?? "" }),
  toUpdate: (form) => ({ subject: form.subject, html: form.html, text: form.text }),
  columns: [
    { label: "Subject", className: "max-w-xs truncate px-2 py-1.5 text-stone-900", value: (t) => t.subject },
  ],
  text: {
    title: "Email templates",
    section: "Email",
    formHint: "The email sent for this event.",
    keyExample: "ORDER_CONFIRMED",
    empty: "No email templates yet. Create one for broadcast or other notifications.",
    loadFailed: "Failed to load email templates",
    saveFailed: "Failed to save email template",
    deleteFailed: "Failed to delete email template",
  },
  renderFields: (form, set) => (
    <>
      <Field label="Subject" required hint={"Use {{name}} style placeholders for changing values."}>
        <input
          type="text"
          value={form.subject}
          onChange={(e) => set("subject", e.target.value)}
          placeholder="{{announcementTitle}}"
          className={fieldClass}
          required
        />
      </Field>
      <Field label="HTML body">
        <textarea
          value={form.html}
          onChange={(e) => set("html", e.target.value)}
          placeholder="<p>Hello {{customerName}}, …</p>"
          rows={10}
          className={`${fieldClass} font-mono`}
        />
      </Field>
      <Field label="Plain text" hint="Shown by mail apps that don't open HTML.">
        <textarea value={form.text} onChange={(e) => set("text", e.target.value)} rows={3} className={fieldClass} />
      </Field>
    </>
  ),
};

export default function AdminEmailTemplatesPage() {
  return <TemplatesPage config={CONFIG} />;
}
