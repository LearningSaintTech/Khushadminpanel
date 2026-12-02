import React, { useState } from "react";
import toast from "react-hot-toast";
import { Loader2 } from "lucide-react";
import { toggleItemActiveStatus } from "../../apis/itemapi";

/**
 * Row switch for an item's active / inactive state.
 * Calls PATCH /items/toggleactiveStatus/:itemId and reports the server's new value via onChange.
 */
export default function ItemActiveToggle({ item, onChange, compact = false }) {
  const [loading, setLoading] = useState(false);
  const itemId = item?._id;
  const isActive = Boolean(item?.isActive);

  const handleClick = async (e) => {
    e.stopPropagation();
    if (!itemId || loading) return;
    setLoading(true);
    try {
      const res = await toggleItemActiveStatus(itemId);
      const next =
        typeof res?.data?.isActive === "boolean" ? res.data.isActive : !isActive;
      onChange?.(itemId, next);
      toast.success(next ? "Item is now active" : "Item is now inactive");
    } catch (err) {
      console.error("Failed to toggle item active status:", err);
      toast.error(err?.message || "Could not change item status");
    } finally {
      setLoading(false);
    }
  };

  const trackSize = compact ? "h-4 w-7" : "h-5 w-9";
  const knobSize = compact ? "h-3 w-3" : "h-4 w-4";
  const knobShift = compact ? "translate-x-3.5" : "translate-x-4.5";

  return (
    <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        role="switch"
        aria-checked={isActive}
        aria-label={isActive ? "Deactivate item" : "Activate item"}
        title={isActive ? "Active: click to deactivate" : "Inactive: click to activate"}
        disabled={loading || !itemId}
        onClick={handleClick}
        className={`relative inline-flex shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-wait disabled:opacity-60 ${trackSize} ${
          isActive ? "bg-emerald-500" : "bg-slate-300"
        }`}
      >
        <span
          className={`inline-block transform rounded-full bg-white shadow transition-transform ${knobSize} ${
            isActive ? knobShift : "translate-x-0.5"
          }`}
        />
      </button>
      {loading ? (
        <Loader2 className={`${compact ? "h-3 w-3" : "h-3.5 w-3.5"} animate-spin text-slate-400`} />
      ) : (
        <span
          className={`${compact ? "text-[10px]" : "text-[11px]"} font-medium ${
            isActive ? "text-emerald-700" : "text-slate-500"
          }`}
        >
          {isActive ? "Active" : "Inactive"}
        </span>
      )}
    </div>
  );
}
