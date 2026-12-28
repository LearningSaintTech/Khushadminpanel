import { useState } from "react";
import { adminNotificationApi } from "../../../../shared/api/notificationApi.js";
import { FormSection } from "../../../../shared/ui/formParts";
import { Field, inputClass } from "./notificationsShared";
import { btnPrimary, formStickyFooter } from "../../../../shared/ui/styles";
import { fieldClass } from "../../../../shared/lib/classNames";
import { Send } from "lucide-react";

const initialEmail = {
  to: "",
  subject: "Test email",
  body: "This is a test email from Khush admin.",
};
const initialSms = {
  countryCode: "+91",
  phoneNumber: "",
  message: "Test SMS from Khush admin.",
};
const initialWhatsApp = {
  countryCode: "+91",
  phoneNumber: "",
  message: "Test WhatsApp from Khush admin.",
};

function StatusLine({ text }) {
  if (!text) return null;
  const ok = text.startsWith("Email sent") || text.startsWith("SMS sent") || text.startsWith("WhatsApp sent");
  return <p className={`text-[12px] ${ok ? "text-success" : "text-danger"}`}>{text}</p>;
}

export default function AdminNotificationTestPage() {
  const [channel, setChannel] = useState("email");
  const [email, setEmail] = useState(initialEmail);
  const [sms, setSms] = useState(initialSms);
  const [whatsapp, setWhatsApp] = useState(initialWhatsApp);
  const [loading, setLoading] = useState({ email: false, sms: false, whatsapp: false });
  const [message, setMessage] = useState({ email: "", sms: "", whatsapp: "" });

  const sendEmail = async (e) => {
    e.preventDefault();
    if (!email.to?.trim()) {
      setMessage((m) => ({ ...m, email: "Email address is required." }));
      return;
    }
    setLoading((l) => ({ ...l, email: true }));
    setMessage((m) => ({ ...m, email: "" }));
    try {
      await adminNotificationApi.testEmail({
        to: email.to.trim(),
        subject: email.subject?.trim() || "Test",
        body: email.body?.trim() || "Test body",
      });
      setMessage((m) => ({ ...m, email: "Email sent (or queued)." }));
    } catch (err) {
      setMessage((m) => ({ ...m, email: err?.message || "Failed to send email." }));
    } finally {
      setLoading((l) => ({ ...l, email: false }));
    }
  };

  const sendSms = async (e) => {
    e.preventDefault();
    const to = sms.phoneNumber?.trim().replace(/\D/g, "") || sms.phoneNumber;
    if (!to) {
      setMessage((m) => ({ ...m, sms: "Phone number is required." }));
      return;
    }
    setLoading((l) => ({ ...l, sms: true }));
    setMessage((m) => ({ ...m, sms: "" }));
    try {
      await adminNotificationApi.testSms({
        countryCode: sms.countryCode?.trim() || "+91",
        phoneNumber: to,
        message: sms.message?.trim() || "Test SMS",
      });
      setMessage((m) => ({ ...m, sms: "SMS sent (or queued)." }));
    } catch (err) {
      setMessage((m) => ({ ...m, sms: err?.message || "Failed to send SMS." }));
    } finally {
      setLoading((l) => ({ ...l, sms: false }));
    }
  };

  const sendWhatsApp = async (e) => {
    e.preventDefault();
    const to = whatsapp.phoneNumber?.trim().replace(/\D/g, "") || whatsapp.phoneNumber;
    if (!to) {
      setMessage((m) => ({ ...m, whatsapp: "Phone number is required." }));
      return;
    }
    setLoading((l) => ({ ...l, whatsapp: true }));
    setMessage((m) => ({ ...m, whatsapp: "" }));
    try {
      await adminNotificationApi.testWhatsApp({
        countryCode: whatsapp.countryCode?.trim() || "+91",
        phoneNumber: to,
        message: whatsapp.message?.trim() || "Test WhatsApp",
      });
      setMessage((m) => ({ ...m, whatsapp: "WhatsApp sent (or queued)." }));
    } catch (err) {
      setMessage((m) => ({ ...m, whatsapp: err?.message || "Failed to send WhatsApp." }));
    } finally {
      setLoading((l) => ({ ...l, whatsapp: false }));
    }
  };

  const current = {
    email: { title: "Email", hint: "One email to one address.", send: sendEmail },
    sms: { title: "SMS", hint: "One text message through the SMS provider.", send: sendSms },
    whatsapp: {
      title: "WhatsApp",
      hint: "One WhatsApp message using the approved template.",
      send: sendWhatsApp,
    },
  }[channel];

  return (
    <div className="text-stone-900">
      <div className="list-bar flex flex-wrap items-center gap-2">
        <h1 className="shrink-0">Send a test</h1>
        <select
          value={channel}
          onChange={(e) => setChannel(e.target.value)}
          className={inputClass}
          aria-label="Send by"
        >
          <option value="email">Email</option>
          <option value="sms">SMS</option>
          <option value="whatsapp">WhatsApp</option>
        </select>
      </div>

      <form onSubmit={current.send}>
        <FormSection title={current.title} hint={current.hint}>
          {channel === "email" ? (
            <>
              <Field label="To (email)" required>
                <input
                  type="email"
                  value={email.to}
                  onChange={(e) => setEmail((s) => ({ ...s, to: e.target.value }))}
                  placeholder="admin@example.com"
                  className={fieldClass}
                  required
                />
              </Field>
              <Field label="Subject">
                <input
                  type="text"
                  value={email.subject}
                  onChange={(e) => setEmail((s) => ({ ...s, subject: e.target.value }))}
                  className={fieldClass}
                />
              </Field>
              <Field label="Body">
                <textarea
                  value={email.body}
                  onChange={(e) => setEmail((s) => ({ ...s, body: e.target.value }))}
                  rows={3}
                  className={fieldClass}
                />
              </Field>
            </>
          ) : null}
          {channel === "sms" ? (
            <>
              <div className="flex gap-2">
                <div className="w-20">
                  <Field label="Country">
                    <input
                      type="text"
                      value={sms.countryCode}
                      onChange={(e) => setSms((s) => ({ ...s, countryCode: e.target.value }))}
                      placeholder="+91"
                      className={fieldClass}
                    />
                  </Field>
                </div>
                <div className="min-w-0 flex-1">
                  <Field label="Phone" required>
                    <input
                      type="tel"
                      value={sms.phoneNumber}
                      onChange={(e) => setSms((s) => ({ ...s, phoneNumber: e.target.value }))}
                      placeholder="9876543210"
                      className={fieldClass}
                    />
                  </Field>
                </div>
              </div>
              <Field label="Message">
                <textarea
                  value={sms.message}
                  onChange={(e) => setSms((s) => ({ ...s, message: e.target.value }))}
                  rows={2}
                  className={fieldClass}
                />
              </Field>
            </>
          ) : null}
          {channel === "whatsapp" ? (
            <>
              <div className="flex gap-2">
                <div className="w-20">
                  <Field label="Country">
                    <input
                      type="text"
                      value={whatsapp.countryCode}
                      onChange={(e) => setWhatsApp((s) => ({ ...s, countryCode: e.target.value }))}
                      placeholder="+91"
                      className={fieldClass}
                    />
                  </Field>
                </div>
                <div className="min-w-0 flex-1">
                  <Field label="Phone" required>
                    <input
                      type="tel"
                      value={whatsapp.phoneNumber}
                      onChange={(e) => setWhatsApp((s) => ({ ...s, phoneNumber: e.target.value }))}
                      placeholder="9876543210"
                      className={fieldClass}
                    />
                  </Field>
                </div>
              </div>
              <Field label="Message">
                <textarea
                  value={whatsapp.message}
                  onChange={(e) => setWhatsApp((s) => ({ ...s, message: e.target.value }))}
                  rows={2}
                  className={fieldClass}
                />
              </Field>
            </>
          ) : null}
          <StatusLine text={message[channel]} />
        </FormSection>
        <div className={formStickyFooter}>
          <button type="submit" disabled={loading[channel]} className={btnPrimary}>
            <Send className="h-3.5 w-3.5" aria-hidden />
            {loading[channel] ? "Sending…" : `Send test ${current.title}`}
          </button>
        </div>
      </form>
    </div>
  );
}
