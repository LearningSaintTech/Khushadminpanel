import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  supportCreateReturn,
  supportPatchReturn,
  supportScheduleReturn,
} from "../api/supportRoomApi";
import { getBackendErrorMessage, RETURN_REASON_OPTIONS } from "../../../../../shared/support/supportRoomConstants";
import { fieldClass, labelClass } from "./actionStyles";
import {
  inferPickupHint,
  needsBlitzPickup,
  ModeTabs,
  OutcomeChoice,
  ReasonAndSubmit,
  ShippingOptions,
  toastPickupResult,
} from "./reversePickupParts";

function collectReturns(order) {
  const out = [];
  for (const it of order?.items || []) {
    for (const r of it.returns || []) {
      out.push({
        ...r,
        lineSku: it.sku,
        lineItemId: String(it._id || it.itemId),
        line: it,
      });
    }
  }
  return out;
}

export default function ReturnAction({ order, onDone }) {
  const items = order?.items || [];
  const allReturns = useMemo(() => collectReturns(order), [order]);
  const openReturns = useMemo(
    () =>
      allReturns.filter((r) =>
        ["returnRequested", "returnApproved", "pickupScheduled"].includes(r.status)
      ),
    [allReturns]
  );
  const scheduleableReturns = useMemo(
    () =>
      allReturns.filter((r) =>
        ["returnRequested", "returnApproved"].includes(r.status) || needsBlitzPickup(r)
      ),
    [allReturns]
  );

  const [mode, setMode] = useState("create"); // create | scheduleExisting | patch
  const [intent, setIntent] = useState("requested"); // requested | schedule
  const [itemId, setItemId] = useState("");
  const [returnReason, setReturnReason] = useState("SIZE");
  const [description, setDescription] = useState("");
  const [returnId, setReturnId] = useState("");
  const [patchDescription, setPatchDescription] = useState("");
  const [supportReason, setSupportReason] = useState("");
  const [bookShadowfax, setBookShadowfax] = useState(true);
  const [bookDelhivery, setBookDelhivery] = useState(true);
  const [bookBlitzshipz, setBookBlitzshipz] = useState(true);
  const [manualTrackingId, setManualTrackingId] = useState("");
  const [saving, setSaving] = useState(false);

  const selectedItem = useMemo(
    () => items.find((it) => String(it._id || it.itemId) === String(itemId)),
    [items, itemId]
  );

  const submit = async (e) => {
    e.preventDefault();
    if (!supportReason.trim()) {
      toast.error("Support reason is required");
      return;
    }
    setSaving(true);
    try {
      if (mode === "create") {
        if (!itemId) {
          toast.error("Select an item");
          setSaving(false);
          return;
        }
        const res = await supportCreateReturn(order.orderId, itemId, {
          returnReason,
          reason: returnReason,
          description,
          supportReason,
          // Support Room always skips customer day-window; app users still enforced.
          bypassReturnWindow: true,
          intent,
          bookShadowfax: intent === "schedule" ? bookShadowfax : undefined,
          bookDelhivery: intent === "schedule" ? bookDelhivery : undefined,
          bookBlitzshipz: intent === "schedule" ? bookBlitzshipz : undefined,
          manualTrackingId:
            intent === "schedule" && manualTrackingId.trim()
              ? manualTrackingId.trim()
              : undefined,
        });
        const data = res?.data?.data || res?.data || {};
        if (intent === "schedule") {
          toastPickupResult(data.pickupResult, "Return");
        } else {
          toast.success("Return requested on behalf of customer");
        }
      } else if (mode === "scheduleExisting") {
        if (!returnId) {
          toast.error("Select a return to schedule");
          setSaving(false);
          return;
        }
        const res = await supportScheduleReturn(returnId, {
          supportReason,
          adminRemark: supportReason,
          bookShadowfax,
          bookDelhivery,
          bookBlitzshipz,
          manualTrackingId: manualTrackingId.trim() || undefined,
        });
        const data = res?.data?.data || res?.data || {};
        toastPickupResult(data.pickupResult, "Return");
      } else {
        if (!returnId) {
          toast.error("Select a return to patch");
          setSaving(false);
          return;
        }
        await supportPatchReturn(returnId, {
          description: patchDescription,
          reason: supportReason,
          supportReason,
        });
        toast.success("Return updated");
      }
      onDone?.();
    } catch (err) {
      toast.error(getBackendErrorMessage(err, "Return action failed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <ModeTabs mode={mode} onChange={setMode} patchLabel="Patch open" />

      {mode === "create" ? (
        <>
          <OutcomeChoice kind="Return" intent={intent} onChange={setIntent} />

          <div>
            <label className={labelClass}>Delivered line *</label>
            <select
              className={fieldClass}
              value={itemId}
              onChange={(e) => setItemId(e.target.value)}
              required
            >
              <option value="">Select…</option>
              {items.map((it) => {
                const id = String(it._id || it.itemId);
                return (
                  <option key={id} value={id}>
                    {(it.sku || "Item") + ` · ${it.status}`}
                  </option>
                );
              })}
            </select>
            {selectedItem ? (
              <p className="mt-1 text-[12px] text-stone-500">{inferPickupHint(selectedItem, "Return")}</p>
            ) : null}
            <p className="mt-1 text-[12px] text-stone-500">
              Return day-window does not apply in Support Room (customer app still enforced).
            </p>
          </div>
          <div>
            <label className={labelClass}>Return reason *</label>
            <select
              className={fieldClass}
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
            >
              {RETURN_REASON_OPTIONS.map((r) => (
                <option key={r.key} value={r.key}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Description</label>
            <textarea
              className={`${fieldClass} min-h-[56px]`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </>
      ) : null}

      {mode === "scheduleExisting" ? (
        <div>
          <label className={labelClass}>Open return to approve + schedule *</label>
          <select
            className={fieldClass}
            value={returnId}
            onChange={(e) => setReturnId(e.target.value)}
            required
          >
            <option value="">Select…</option>
            {scheduleableReturns.map((r) => {
              const id = String(r._id || r.id);
              return (
                <option key={id} value={id}>
                  {(r.lineSku || "Return") + ` · ${r.status} · ${r.reason || ""}`}
                </option>
              );
            })}
          </select>
          <p className="mt-1 text-[12px] text-stone-500">
            Uses the same approve + shipping-partner booking path as Orders.
          </p>
        </div>
      ) : null}

      {mode === "patch" ? (
        <>
          <div>
            <label className={labelClass}>Open return *</label>
            <select
              className={fieldClass}
              value={returnId}
              onChange={(e) => setReturnId(e.target.value)}
              required
            >
              <option value="">Select…</option>
              {openReturns.map((r) => {
                const id = String(r._id || r.id);
                return (
                  <option key={id} value={id}>
                    {(r.lineSku || "Return") + ` · ${r.status} · ${r.reason || ""}`}
                  </option>
                );
              })}
            </select>
          </div>
          <div>
            <label className={labelClass}>Description</label>
            <textarea
              className={`${fieldClass} min-h-[56px]`}
              value={patchDescription}
              onChange={(e) => setPatchDescription(e.target.value)}
            />
          </div>
        </>
      ) : null}

      {(mode === "create" && intent === "schedule") || mode === "scheduleExisting" ? (
        <ShippingOptions
          item={
            mode === "create"
              ? selectedItem
              : scheduleableReturns.find((x) => String(x._id || x.id) === String(returnId))?.line
          }
          bookBlitzshipz={bookBlitzshipz}
          setBookBlitzshipz={setBookBlitzshipz}
          bookShadowfax={bookShadowfax}
          setBookShadowfax={setBookShadowfax}
          bookDelhivery={bookDelhivery}
          setBookDelhivery={setBookDelhivery}
          manualTrackingId={manualTrackingId}
          setManualTrackingId={setManualTrackingId}
        />
      ) : null}

      <ReasonAndSubmit
        kind="Return"
        mode={mode}
        intent={intent}
        reason={supportReason}
        onReason={setSupportReason}
        saving={saving}
      />
    </form>
  );
}
