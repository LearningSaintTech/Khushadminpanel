import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { Plus, Save } from "lucide-react";
import { getSubAdmins } from "../../subadmins/subadminsApi";
import { getSupportSettings, saveSupportSettings } from "../tickets/supportTicketsApi";
import { Field, LoadingBlock } from "../../notifications/notificationsShared";
import { FormSection } from "../../../../../shared/ui/formParts";
import { btnOutline, btnPrimary } from "../../../../../shared/ui/styles";
import { DeleteAction, ListBar } from "../../../../../shared/ui/ListBar";
import { Alert, Select } from "../../../../../shared/ui/ui";
import { fieldClass } from "../../../../../shared/lib/classNames";
import { unwrapData } from "../../../../../shared/support/supportShared";
import { normalizeRole } from "../../../../../shared/auth/authRole";

const AI_CHANNELS = ["WEB", "APP", "WHATSAPP"];
const CHANNEL_NAMES = { WEB: "Website", APP: "App", WHATSAPP: "WhatsApp" };

function NumberInput({ value, onChange, min = 0, max, step = 1, disabled }) {
  return (
    <input
      type="number"
      className={fieldClass}
      value={value ?? ""}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
    />
  );
}

function YesNo({ checked, onChange, label, hint, disabled }) {
  return (
    <Field label={label} hint={hint}>
      <Select value={checked ? "yes" : "no"} disabled={disabled} onChange={(e) => onChange(e.target.value === "yes")} aria-label={label}>
        <option value="yes">Yes</option>
        <option value="no">No</option>
      </Select>
    </Field>
  );
}

/** Who may approve the refunds and wallet changes they asked for themselves. */
function SelfApprovers({ value = [], disabled, onChange }) {
  const [people, setPeople] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    getSubAdmins(1, 100)
      .then((res) => setPeople(unwrapData(res)?.subadmins || []))
      .catch(() => setFailed(true));
  }, []);
  const chosen = new Set(value.map(String));
  const toggle = (id) => onChange(chosen.has(id) ? [...chosen].filter((x) => x !== id) : [...chosen, id]);
  return (
    <Field label="Can approve their own requests" hint="Up to their limit, and only wallet money for a returned item that is back at the warehouse, never twice. Everything else still needs a second person.">
      {failed ? <p className="text-[13px] text-danger">The list of sub-admins could not be loaded.</p> : !people ? <p className="text-[13px] text-muted">Loading…</p> : (
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {people.filter((p) => p.isActive !== false || chosen.has(String(p._id))).map((p) => (
            <label key={p._id} className="flex items-center gap-1.5 text-[13px] text-ink">
              <input type="checkbox" disabled={disabled} checked={chosen.has(String(p._id))} onChange={() => toggle(String(p._id))} />
              {p.name || p.phoneNumber}
            </label>
          ))}
        </div>
      )}
    </Field>
  );
}

export default function SupportSettingsPage() {
  const role = normalizeRole(useSelector((s) => s.global?.role));
  const canEdit = role === "ADMIN";
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getSupportSettings()
      .then((res) => setForm(unwrapData(res)))
      .catch((err) => toast.error(err?.message || "Failed to load support settings"));
  }, []);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const setNested = (key, sub, value) => setForm((f) => ({ ...f, [key]: { ...(f?.[key] || {}), [sub]: value } }));

  const toggleChannel = (c) => {
    const cur = new Set(form.aiChannels || []);
    if (cur.has(c)) cur.delete(c);
    else cur.add(c);
    set("aiChannels", [...cur]);
  };

  const quick = form?.quickReplies || [];
  const setQuick = (i, key, value) => set("quickReplies", quick.map((q, j) => (j === i ? { ...q, [key]: value } : q)));

  const save = async () => {
    setSaving(true);
    try {
      const body = {
        aiEnabled: form.aiEnabled,
        aiChannels: form.aiChannels,
        aiMaxTurns: form.aiMaxTurns,
        aiIdleNoticeMinutes: form.aiIdleNoticeMinutes,
        aiIdleCloseMinutes: form.aiIdleCloseMinutes,
        maxOpenPerAgent: form.maxOpenPerAgent,
        routingWindowDays: form.routingWindowDays,
        reopenHoldMinutes: form.reopenHoldMinutes,
        firstReplySlaMinutes: form.firstReplySlaMinutes,
        waitingReminderHours: form.waitingReminderHours,
        waitingAutoResolveHours: form.waitingAutoResolveHours,
        autoCloseResolvedHours: form.autoCloseResolvedHours,
        repeatContactWindowDays: form.repeatContactWindowDays,
        repeatContactThreshold: form.repeatContactThreshold,
        csatEnabled: form.csatEnabled,
        autoApproveExchange: form.autoApproveExchange,
        refundApprovalLimits: form.refundApprovalLimits,
        selfApprovers: form.selfApprovers || [],
        quickReplies: quick.filter((q) => q.title?.trim() && q.text?.trim()),
      };
      const res = await saveSupportSettings(body);
      setForm(unwrapData(res));
      toast.success("Support settings saved");
    } catch (err) {
      toast.error(err?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <LoadingBlock />;
  const dis = !canEdit;
  const limits = form.refundApprovalLimits || {};

  return (
    <div className="space-y-2.5 text-stone-900">
      <ListBar title="Support settings">
        {canEdit ? (
          <button type="button" className={btnPrimary} disabled={saving} onClick={save}>
            <Save size={14} aria-hidden /> {saving ? "Saving…" : "Save"}
          </button>
        ) : null}
      </ListBar>

      {canEdit ? null : <Alert tone="warning">Only an admin can change these settings. You can view them.</Alert>}

      <div className="grid gap-2.5 lg:grid-cols-2">
        <FormSection title="AI assistant" hint="The AI answers first on the chosen channels and hands over to a person when needed. It never moves money.">
          <YesNo checked={form.aiEnabled} disabled={dis} onChange={(v) => set("aiEnabled", v)} label="AI answers first" hint="No sends every chat straight to a person." />
          <Field label="Channels the AI answers">
            <div className="flex flex-wrap gap-3">
              {AI_CHANNELS.map((c) => (
                <label key={c} className="flex items-center gap-1 text-[12px] text-stone-700">
                  <input type="checkbox" disabled={dis || !form.aiEnabled} checked={(form.aiChannels || []).includes(c)} onChange={() => toggleChannel(c)} />
                  {CHANNEL_NAMES[c]}
                </label>
              ))}
            </div>
            <p className="mt-1 text-[12px] text-stone-500">
              Email and contact-form messages always go to a person.
            </p>
          </Field>
          <Field label="Max AI turns before handover" hint="Customer messages the AI may answer about one issue (1–30).">
            <NumberInput value={form.aiMaxTurns} min={1} max={30} disabled={dis} onChange={(v) => set("aiMaxTurns", v)} />
          </Field>
          <Field label="Quiet customer: say it's closing after (min)" hint="Minutes after the AI's answer with no new message. Website and app only. 0 = never close by itself.">
            <NumberInput value={form.aiIdleNoticeMinutes ?? 3} min={0} max={1440} disabled={dis} onChange={(v) => set("aiIdleNoticeMinutes", v)} />
          </Field>
          <Field label="Then resolve after (min)" hint="Minutes after that message. The customer can still write again later.">
            <NumberInput value={form.aiIdleCloseMinutes ?? 2} min={1} max={1440} disabled={dis} onChange={(v) => set("aiIdleCloseMinutes", v)} />
          </Field>
        </FormSection>

        <FormSection title="Routing" hint="New chats go to the online agent with the fewest open chats, up to their limit.">
          <Field label="Max open chats per agent" hint="Default for every agent; an agent's own limit overrides it (1–100).">
            <NumberInput value={form.maxOpenPerAgent} min={1} max={100} disabled={dis} onChange={(v) => set("maxOpenPerAgent", v)} />
          </Field>
          <Field label="Route chats active in the last (days)" hint="Older open chats don't use up an agent's limit, and older waiting chats must be assigned by hand (1–365).">
            <NumberInput value={form.routingWindowDays ?? 7} min={1} max={365} disabled={dis} onChange={(v) => set("routingWindowDays", v)} />
          </Field>
          <Field label="Keep a reopened chat for its agent (min)" hint="When a customer writes again on a resolved chat and that agent is offline. After this it goes to someone else. 0 = move at once.">
            <NumberInput value={form.reopenHoldMinutes ?? 15} min={0} max={1440} disabled={dis} onChange={(v) => set("reopenHoldMinutes", v)} />
          </Field>
          <Field label="Customer writes often: high priority" hint="This many chats from one customer inside the window makes the next one HIGH.">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[12px] text-stone-500">Chats</span>
                <NumberInput value={form.repeatContactThreshold} min={1} max={50} disabled={dis} onChange={(v) => set("repeatContactThreshold", v)} />
              </div>
              <div>
                <span className="text-[12px] text-stone-500">Window (days)</span>
                <NumberInput value={form.repeatContactWindowDays} min={1} max={90} disabled={dis} onChange={(v) => set("repeatContactWindowDays", v)} />
              </div>
            </div>
          </Field>
        </FormSection>

        <FormSection title="Reply deadlines" hint="Minutes to the first human reply after handover. Missed deadlines raise priority and alert the team.">
          <div className="grid grid-cols-3 gap-2">
            {["HIGH", "MEDIUM", "LOW"].map((p) => (
              <Field key={p} label={`${p[0]}${p.slice(1).toLowerCase()} (min)`}>
                <NumberInput value={form.firstReplySlaMinutes?.[p]} min={1} max={10080} disabled={dis} onChange={(v) => setNested("firstReplySlaMinutes", p, v)} />
              </Field>
            ))}
          </div>
        </FormSection>

        <FormSection title="Waiting & closing" hint="Timers run every 5 minutes.">
          <div className="grid grid-cols-3 gap-2">
            <Field label="Remind after (h)" hint="Customer silent">
              <NumberInput value={form.waitingReminderHours} min={1} max={720} disabled={dis} onChange={(v) => set("waitingReminderHours", v)} />
            </Field>
            <Field label="Resolve after (h)" hint="After reminder">
              <NumberInput value={form.waitingAutoResolveHours} min={1} max={720} disabled={dis} onChange={(v) => set("waitingAutoResolveHours", v)} />
            </Field>
            <Field label="Close after (h)" hint="Once resolved">
              <NumberInput value={form.autoCloseResolvedHours} min={1} max={2160} disabled={dis} onChange={(v) => set("autoCloseResolvedHours", v)} />
            </Field>
          </div>
          <YesNo checked={form.csatEnabled} disabled={dis} onChange={(v) => set("csatEnabled", v)} label="Ask customers to rate the chat" hint="1–5 stars when a chat is resolved." />
        </FormSection>

        <FormSection title="Refund approvals" hint="Refunds and wallet changes need a second person: whoever asked cannot approve, unless you allow it below. Agents can only request.">
          <div className="grid grid-cols-3 gap-2">
            <Field label="Admin (₹)" hint="0 = no limit">
              <NumberInput value={limits.admin} min={0} disabled={dis} onChange={(v) => setNested("refundApprovalLimits", "admin", v)} />
            </Field>
            <Field label="Super sub-admin (₹)" hint="0 = cannot approve">
              <NumberInput value={limits.super_subadmin} min={0} disabled={dis} onChange={(v) => setNested("refundApprovalLimits", "super_subadmin", v)} />
            </Field>
            <Field label="Sub-admin (₹)" hint="0 = cannot approve">
              <NumberInput value={limits.subadmin} min={0} disabled={dis} onChange={(v) => setNested("refundApprovalLimits", "subadmin", v)} />
            </Field>
          </div>
          {canEdit ? <SelfApprovers value={form.selfApprovers} disabled={dis} onChange={(v) => set("selfApprovers", v)} /> : null}
        </FormSection>

        <FormSection title="Exchanges" hint="Auto-approval needs: in the exchange window, replacement in stock, not pricier, and the customer under 4 exchanges in 30 days.">
          <YesNo checked={form.autoApproveExchange} disabled={dis} onChange={(v) => set("autoApproveExchange", v)} label="Approve safe exchanges automatically" hint="Anything else waits for a person." />
        </FormSection>
      </div>

      <FormSection title="Quick replies" hint="Ready-made answers agents can insert in one click (up to 50).">
        <div className="space-y-2">
          {quick.map((q, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[180px_minmax(0,1fr)_auto]">
              <input className={fieldClass} placeholder="Title" maxLength={80} value={q.title || ""} disabled={dis} onChange={(e) => setQuick(i, "title", e.target.value)} />
              <textarea className={`${fieldClass} min-h-[34px]`} rows={1} placeholder="Message text" maxLength={1000} value={q.text || ""} disabled={dis} onChange={(e) => setQuick(i, "text", e.target.value)} />
              {canEdit ? (
                <DeleteAction label="Remove this reply" onClick={() => set("quickReplies", quick.filter((_, j) => j !== i))} />
              ) : null}
            </div>
          ))}
          {canEdit && quick.length < 50 ? (
            <button type="button" className={`${btnOutline} flex items-center gap-1`} onClick={() => set("quickReplies", [...quick, { title: "", text: "" }])}>
              <Plus size={13} /> Add quick reply
            </button>
          ) : null}
        </div>
      </FormSection>
    </div>
  );
}
