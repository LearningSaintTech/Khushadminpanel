import { useState } from "react";
import toast from "react-hot-toast";
import { supportSyncTracking } from "../api/supportRoomApi";
import { getBackendErrorMessage, trackingRefreshMessage } from "../../../../../shared/support/supportRoomConstants";
import { fieldClass, labelClass } from "./actionStyles";

export default function SyncTrackingAction({ order, onDone }) {
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [lastResult, setLastResult] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast.error("Support reason is required");
      return;
    }
    setSaving(true);
    try {
      const res = await supportSyncTracking(order.orderId, { reason });
      const data = res?.data?.data || res?.data || {};
      setLastResult(data.results || data);
      const { ok, text } = trackingRefreshMessage(data.summary);
      (ok ? toast.success : toast.error)(text);
      onDone?.();
    } catch (err) {
      toast.error(getBackendErrorMessage(err, "Sync failed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <p className="text-sm text-stone-600">
        Gets the latest tracking from BlitzShipz, Delhivery and Shadowfax for this order.
      </p>
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
        Shiprocket parcels cannot be refreshed from here yet.
      </div>
      <div>
        <label className={labelClass}>Support reason *</label>
        <textarea
          className={`${fieldClass} min-h-[64px]`}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
          placeholder="e.g. Customer reports status stuck — syncing carriers"
        />
      </div>
      <button
        type="submit"
        disabled={saving}
        className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
      >
        {saving ? "Syncing…" : "Sync tracking"}
      </button>
      {lastResult ? (
        <pre className="max-h-40 overflow-auto rounded-lg bg-stone-50 p-3 text-[12px] text-stone-600">
          {JSON.stringify(lastResult, null, 2)}
        </pre>
      ) : null}
    </form>
  );
}
