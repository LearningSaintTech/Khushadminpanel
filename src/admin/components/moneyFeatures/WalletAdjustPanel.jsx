import { useState } from "react";
import { AlertCircle, Send, Minus, Plus, X } from "lucide-react";
import { adjustWallet } from "../../apis/MoneyFeaturesapi";
import { inputClass } from "./moneyFeaturesShared";
import { fmtInr } from "./walletLabels";

/** Ask to add money to, or take money from, one customer's cash wallet. A second person approves it. */
export function WalletAdjustPanel({
  row,
  onClose,
  onSuccess,
}) {
  const [action, setAction] = useState("credit");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const current = Number(row.balance || 0);
  const delta = Number(amount);
  const projected =
    Number.isFinite(delta) && delta > 0
      ? action === "credit"
        ? current + delta
        : Math.max(0, current - delta)
      : null;

  const handleApply = async () => {
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError("Enter a valid amount.");
      return;
    }
    if (!reason?.trim()) {
      setError("Reason is required.");
      return;
    }

    setSubmitting(true);
    setError("");
    const payload = {
      userId: String(row.userId),
      walletType: "cash",
      action,
      amount: amt,
      reason: reason.trim(),
    };

    try {
      await adjustWallet(payload);
      onSuccess();
      onClose();
    } catch (err) {
      console.error("Wallet adjust failed:", err);
      setError(err?.message || "Could not be sent. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-lg border border-brand-200 bg-white p-3 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-stone-600">
          <span className="font-medium text-stone-900">{row.userName || "Customer"}</span>
          {row.userPhone && <span className="ml-2 text-stone-500">{row.userPhone}</span>}
          <span className="ml-2 tabular-nums font-semibold text-stone-800">
            {fmtInr(current)}
          </span>
          {projected != null && (
            <span className="ml-1 tabular-nums text-brand-600">→ {fmtInr(projected)}</span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
          aria-label="Close"
        >
          <X size={16} />
        </button>
      </div>

      {error && (
        <p className="mb-2 flex items-center gap-1 text-xs text-red-700">
          <AlertCircle size={14} className="shrink-0" />
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-end gap-2">
        <div className="flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5">
          <button
            type="button"
            title="Add money"
            onClick={() => setAction("credit")}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
              action === "credit"
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-stone-500 hover:bg-white hover:text-emerald-700"
            }`}
          >
            <Plus size={16} strokeWidth={2.5} />
          </button>
          <button
            type="button"
            title="Take money away"
            onClick={() => setAction("debit")}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
              action === "debit"
                ? "bg-rose-600 text-white shadow-sm"
                : "text-stone-500 hover:bg-white hover:text-rose-700"
            }`}
          >
            <Minus size={16} strokeWidth={2.5} />
          </button>
        </div>

        <div className="min-w-[100px] flex-1">
          <label className="mb-0.5 block text-[12px] font-medium text-stone-500">
            Amount (₹)
          </label>
          <input
            type="number"
            min="0.01"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="10"
            autoFocus
            className={`${inputClass} w-full tabular-nums`}
          />
        </div>

        <div className="min-w-[160px] flex-[2]">
          <label className="mb-0.5 block text-[12px] font-medium text-stone-500">
            Reason
          </label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Why the balance should change"
            className={`${inputClass} w-full`}
          />
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleApply}
          className="inline-flex h-[34px] items-center gap-1.5 rounded-lg bg-brand-600 px-3 text-[12px] font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {submitting ? (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          ) : (
            <Send size={14} />
          )}
          Send for approval
        </button>
      </div>
    </div>
  );
}
