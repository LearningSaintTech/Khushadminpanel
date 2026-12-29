import toast from "react-hot-toast";
import { fieldClass, labelClass } from "./actionStyles";

/** Pieces the Return and Exchange actions share. `kind` is "Return" or "Exchange". */

const isBlitzItem = (item) => Boolean(item?.blitzshipz?.awb && item?.blitzshipz?.orderId);

/** Pickup number of a return or exchange, whichever courier has it. */
export function reverseAwbFromDoc(doc) {
  if (!doc || typeof doc !== "object") return null;
  return (
    doc.blitzshipz?.returnPickup?.awb ||
    doc.blitzshipz?.returnPickup?.reverseOrderId ||
    doc.shadowfax?.returnPickup?.awb ||
    doc.delhivery?.returnPickup?.waybill ||
    doc.returnPickup?.awb ||
    doc.returnPickup?.waybill ||
    doc.returnPickup?.manualTrackingId ||
    doc.pickupAwb ||
    null
  );
}

/** BlitzShipz return or exchange that is approved but has no pickup booked. */
export function needsBlitzPickup(doc) {
  return (
    doc?.returnPickupMethod === "BLITZSHIPZ" &&
    ["returnApproved", "exchangeApproved", "pickupScheduled"].includes(doc.status) &&
    !reverseAwbFromDoc(doc)
  );
}

export function inferPickupHint(item, kind) {
  if (!item) return "Carrier resolved from original forward shipment on approve.";
  if (isBlitzItem(item)) {
    return "Delivered with BlitzShipz. Approving books the pickup with BlitzShipz and charges its wallet.";
  }
  if (item?.shadowfax?.awb) {
    return "Forward was Shadowfax → approve will book Shadowfax reverse pickup.";
  }
  if (item?.delhivery?.waybill) {
    return "Forward was Delhivery → approve will book Delhivery reverse pickup.";
  }
  if (item?.shiprocket?.awb || item?.shiprocket?.orderId) {
    return "Forward was Shiprocket → pickup books via Shiprocket auto flow.";
  }
  return `Approve uses the same shipping-partner flow as Orders ${kind.toLowerCase()} approval.`;
}

export function toastPickupResult(pickup, kind) {
  if (!pickup) {
    toast.success(`${kind} scheduled flow completed`);
    return;
  }
  if (pickup.scheduled) {
    toast.success(pickup.message || `${kind} approved and pickup scheduled`);
  } else if (pickup.error || pickup.bookError || pickup.assignError) {
    toast.error(
      `${kind} approved but pickup incomplete: ${
        pickup.error || pickup.bookError || pickup.assignError
      }`
    );
  } else if (pickup.message) {
    toast.success(`${kind} approved. ${pickup.message}`);
  } else {
    toast.success(`${kind} approved`);
  }
}

/** Create / Schedule open / Patch open. */
export function ModeTabs({ mode, onChange, patchLabel }) {
  return (
    <div className="flex flex-wrap gap-2 text-sm">
      {[
        { id: "create", label: "Create" },
        { id: "scheduleExisting", label: "Schedule open" },
        { id: "patch", label: patchLabel },
      ].map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={`rounded-lg px-3 py-1.5 ${
            mode === tab.id ? "bg-brand-600 text-white" : "bg-stone-100 text-stone-700"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

/** Only ask for it, or book the pickup now. */
export function OutcomeChoice({ kind, intent, onChange }) {
  return (
    <div>
      <label className={labelClass}>Outcome *</label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <label
          className={`rounded-xl border px-3 py-2 cursor-pointer ${
            intent === "requested"
              ? "border-brand-400 bg-brand-50"
              : "border-stone-200"
          }`}
        >
          <input
            type="radio"
            className="mr-2"
            checked={intent === "requested"}
            onChange={() => onChange("requested")}
          />
          <span className="text-sm font-medium">Requested</span>
          <span className="block text-[12px] text-stone-500 mt-0.5">
            Create {kind.toLowerCase()} only — approve later like a customer request.
          </span>
        </label>
        <label
          className={`rounded-xl border px-3 py-2 cursor-pointer ${
            intent === "schedule"
              ? "border-brand-400 bg-brand-50"
              : "border-stone-200"
          }`}
        >
          <input
            type="radio"
            className="mr-2"
            checked={intent === "schedule"}
            onChange={() => onChange("schedule")}
          />
          <span className="text-sm font-medium">Schedule</span>
          <span className="block text-[12px] text-stone-500 mt-0.5">
            Create → approve → book reverse pickup with shipping partner (Orders flow).
          </span>
        </label>
      </div>
    </div>
  );
}

export function ShippingOptions({
  item,
  bookBlitzshipz,
  setBookBlitzshipz,
  bookShadowfax,
  setBookShadowfax,
  bookDelhivery,
  setBookDelhivery,
  manualTrackingId,
  setManualTrackingId,
}) {
  return (
    <div className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 space-y-2">
      <p className="text-[12px] font-semibold uppercase tracking-wide text-stone-500">
        Shipping partner options
      </p>
      {isBlitzItem(item) ? (
        <label className="flex items-center gap-2 text-sm text-stone-700">
          <input
            type="checkbox"
            checked={bookBlitzshipz}
            onChange={(e) => setBookBlitzshipz(e.target.checked)}
          />
          Book with BlitzShipz (charges the BlitzShipz wallet)
        </label>
      ) : (
        <>
          <label className="flex items-center gap-2 text-sm text-stone-700">
            <input
              type="checkbox"
              checked={bookShadowfax}
              onChange={(e) => setBookShadowfax(e.target.checked)}
            />
            Book with Shadowfax if method is Shadowfax manual
          </label>
          <label className="flex items-center gap-2 text-sm text-stone-700">
            <input
              type="checkbox"
              checked={bookDelhivery}
              onChange={(e) => setBookDelhivery(e.target.checked)}
            />
            Book with Delhivery if method is Delhivery manual
          </label>
        </>
      )}
      <div>
        <label className={labelClass}>Manual reverse AWB (optional)</label>
        <input
          className={fieldClass}
          value={manualTrackingId}
          onChange={(e) => setManualTrackingId(e.target.value)}
          placeholder="Only if already booked outside system"
        />
      </div>
    </div>
  );
}

export function ReasonAndSubmit({ kind, mode, intent, reason, onReason, saving }) {
  return (
    <>
      <div>
        <label className={labelClass}>Support reason *</label>
        <textarea
          className={`${fieldClass} min-h-[64px]`}
          value={reason}
          onChange={(e) => onReason(e.target.value)}
          required
        />
      </div>
      <button
        type="submit"
        disabled={saving}
        className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
      >
        {saving
          ? "Saving…"
          : mode === "create"
            ? intent === "schedule"
              ? "Create & schedule pickup"
              : `Create ${kind.toLowerCase()} request`
            : mode === "scheduleExisting"
              ? "Approve & schedule pickup"
              : `Patch ${kind.toLowerCase()}`}
      </button>
    </>
  );
}
