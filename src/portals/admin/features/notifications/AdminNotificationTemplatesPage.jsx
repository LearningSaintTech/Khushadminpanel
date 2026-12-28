import { adminNotificationApi } from "../../../../shared/api/notificationApi.js";
import { Field } from "../../../../shared/ui/RecordForm";
import { fieldClass } from "../../../../shared/lib/classNames";
import { TemplatesPage } from "./TemplatesPage";

const CONFIG = {
  api: {
    list: (params) => adminNotificationApi.listTemplates(params),
    create: (body) => adminNotificationApi.createTemplate(body),
    update: (id, body) => adminNotificationApi.updateTemplate(id, body),
    remove: (id) => adminNotificationApi.deleteTemplate(id),
  },
  fields: ["title", "body", "module"],
  toCreate: (form) => ({ title: form.title.trim(), body: form.body?.trim() ?? "", module: form.module?.trim() || undefined }),
  toUpdate: (form) => ({ title: form.title, body: form.body, module: form.module || undefined }),
  columns: [
    { label: "Title", className: "px-2 py-1.5 text-stone-900", value: (t) => t.title },
    { label: "Module", className: "px-2 py-1.5 text-stone-600", value: (t) => t.module || "—" },
  ],
  text: {
    title: "In-app templates",
    section: "In-app message",
    formHint: "What customers see in the app's notification list.",
    keyExample: "OFFER_ALERT",
    empty: "No templates yet. Create one for in-app notifications (broadcast or custom events).",
    loadFailed: "Failed to load templates",
    saveFailed: "Failed to save template",
    deleteFailed: "Failed to delete template",
  },
  renderFields: (form, set) => (
    <>
      <Field
        label="Title"
        required
        hint={"Names: {{userName}} (first name, “there” if missing), {{fullName}}, {{userName|Friend}} (your own fallback)."}
      >
        <input
          type="text"
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder="Hi {{userName}}, your order is confirmed"
          className={fieldClass}
          required
        />
      </Field>
      <Field label="Body">
        <textarea
          value={form.body}
          onChange={(e) => set("body", e.target.value)}
          placeholder="Your order {{orderId}} is confirmed."
          rows={4}
          className={fieldClass}
        />
      </Field>
      <Field label="Module">
        <input
          type="text"
          value={form.module}
          onChange={(e) => set("module", e.target.value)}
          placeholder="order, broadcast…"
          className={fieldClass}
        />
      </Field>
    </>
  ),
};

export default function AdminNotificationTemplatesPage() {
  return <TemplatesPage config={CONFIG} />;
}
