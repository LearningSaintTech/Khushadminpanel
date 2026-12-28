import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Loader2, Save } from "lucide-react";
import { getEarningsPolicy, updateEarningsPolicy } from "./earningsApi";
import { Field } from "../../../../shared/ui/RecordForm";
import { apiMessage, extractCommunityRecord } from "../community/communityShared";
import { btnPrimary } from "../../../../shared/ui/styles";
import { fieldClass } from "../../../../shared/lib/classNames";

const FIELDS = [
  { key: "creatorCommissionRatePct", label: "Creator commission (%)", hint: "When an item is bought from their post or reel.", min: 0, max: 100, step: "0.01", required: true },
  { key: "designerCommissionRatePct", label: "Designer commission (%)", hint: "When an item they designed is bought.", min: 0, max: 100, step: "0.01", required: true },
  { key: "minPayoutAmount", label: "Smallest payout (₹)", hint: "People can't ask for less than this.", min: 1, step: "0.01", required: true },
  { key: "returnWindowDaysOverride", label: "Return window (days)", hint: "Commissions wait this long after delivery. Leave empty to use the shop's return policy.", min: 0, step: "1" },
];

const EarningsPolicy = () => {
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const policy = extractCommunityRecord(await getEarningsPolicy()) || {};
      setForm(Object.fromEntries(FIELDS.map(({ key }) => [key, policy[key] != null ? String(policy[key]) : ""])));
    } catch (err) {
      toast.error(apiMessage(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await updateEarningsPolicy(Object.fromEntries(FIELDS.map(({ key }) => [key, form[key] === "" ? null : Number(form[key])])));
      toast.success("Policy saved");
      await load();
    } catch (err) {
      toast.error(apiMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="text-stone-900">
      <div className="list-bar flex items-center">
        <h1>Policy</h1>
      </div>
      <form onSubmit={save}>
        <section>
          <div className="box-head">
            <h2 className="text-xs font-semibold text-stone-900">Rates and limits</h2>
            <p className="mt-0.5 text-[12px] text-stone-500">What creators and designers earn from each sale.</p>
          </div>
          {form ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {FIELDS.map(({ key, label, hint, required, ...limits }) => (
                <Field key={key} label={label} hint={hint} required={required}>
                  <input
                    type="number"
                    {...limits}
                    required={required}
                    className={fieldClass}
                    value={form[key]}
                    onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
                  />
                </Field>
              ))}
            </div>
          ) : <Loader2 className="h-4 w-4 animate-spin text-brand-600" aria-label="Loading" />}
        </section>
        <div className="form-foot flex items-center justify-end">
          <button type="submit" disabled={saving || !form} className={btnPrimary}>
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Save className="h-3.5 w-3.5" aria-hidden />}
            Save
          </button>
        </div>
      </form>
    </div>
  );
};

export default EarningsPolicy;
