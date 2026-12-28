import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { X } from "lucide-react";
import { deleteCartChargeRule, deleteCartCharges, getCartCharges, toggleCartChargeStatus } from "./cartChargesApi";
import {
  CreateButton,
  DeleteAction,
  EditAction,
  ListBar,
  ListError,
  OnOff,
  PageBar,
  PowerAction,
  RowActions,
  TableMessage,
} from "../../../../shared/ui/ListBar";
import { useAdminPath } from "../../../../shared/ui/useAdminPath";
import { loadAllPages, useFullList } from "../../../../shared/ui/useFullList";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { ACTIVE_OPTIONS as STATUSES } from "../../../../shared/ui/listOptions";
import { anyErrorText as errorText } from "../../../../shared/api/errorText";
import { rupees } from "../../../../shared/lib/formatMoney";

const loadCharges = () =>
  loadAllPages(async (page, size) => {
    const res = await getCartCharges(page, size);
    const data = res?.data || res || {};
    return data.data || data.cartCharges || data;
  });

const chargesOf = (config) => [config.cartCharge || []].flat();
function chargeText(charge) {
  const { type, value } = charge.rules || {};
  if (value === undefined || value === null) return "";
  return String(type || "").startsWith("PERCENT") ? `${value}%` : rupees(value);
}

function cartRange({ rules = {} }) {
  if (rules.min === undefined && rules.max === undefined) return "";
  return `Cart value ${rupees(rules.min)} to ${rules.max ? rupees(rules.max) : "any amount"}`;
}

export default function CartCharges() {
  const navigate = useNavigate();
  const ap = useAdminPath();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const match = useCallback(
    (config) =>
      (!status || String(Boolean(config.isActive)) === status) &&
      chargesOf(config).map((c) => c.key || "").join(" ").toLowerCase().includes(search.toLowerCase()),
    [search, status],
  );
  const { shown, loading, error, setError, reload, pageBar } = useFullList({ load: loadCharges, match });

  const run = async (action, fallback) => {
    setBusy(true);
    try {
      await action();
      await reload();
    } catch (err) {
      setError(errorText(err, fallback));
    } finally {
      setBusy(false);
    }
  };

  const remove = (config) => {
    if (!window.confirm("Delete this set of cart charges?")) return;
    run(() => deleteCartCharges(config._id), "Failed to delete cart charges");
  };

  const removeCharge = (config, key) => {
    if (!window.confirm(`Delete the charge "${key}"?`)) return;
    run(async () => {
      const res = await deleteCartChargeRule(config._id, key);
      if ((res?.success ?? res?.data?.success) === false) throw new Error(res?.message || res?.data?.message);
      toast.success("Charge deleted");
    }, "Failed to delete charge");
  };

  return (
    <div className="text-stone-900">
      <ListBar
        title="Cart charges"
        search={{ value: search, placeholder: "Search charge name", onSearch: setSearch, live: true }}
        fields={[{ key: "status", label: "Status", type: "select", value: status, options: STATUSES, wide: true }]}
        onApply={(values) => setStatus(values.status)}
      >
        <CreateButton onClick={() => navigate(ap("cart-charges/create"))} />
      </ListBar>
      <ListError>{error}</ListError>
      <div className={tableScrollShell}>
        <table className="w-full min-w-[640px] text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Charges</th>
              <th className={`${thClass} w-32`}>Created</th>
              <th className={`${thClass} w-28`}>Status</th>
              <th className={`${thClass} w-32 text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading || !shown.length ? (
              <TableMessage columns={4} loading={loading}>{search || status ? "No cart charges match." : "No cart charges yet."}</TableMessage>
            ) : (
              shown.map((config) => (
                <tr key={config._id}>
                  <td>
                    <div className="flex flex-wrap gap-1.5">
                      {chargesOf(config).map((charge, index) => (
                        <span
                          key={`${charge.key}-${index}`}
                          title={cartRange(charge)}
                          className="inline-flex items-center gap-1 rounded-lg border border-line bg-canvas-muted px-2 py-0.5 text-[12px] text-stone-700"
                        >
                          <span className="font-medium text-stone-900">{charge.key}</span>
                          {chargeText(charge)}
                          {charge.isCODSpecial ? <span className="text-stone-500">COD only</span> : null}
                          {charge.israzorpaySpecial ? <span className="text-stone-500">Online only</span> : null}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => removeCharge(config, charge.key)}
                            className="text-stone-400 hover:text-danger"
                            title="Delete this charge"
                            aria-label={`Delete charge ${charge.key}`}
                          >
                            <X size={12} aria-hidden />
                          </button>
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="whitespace-nowrap text-stone-600">
                    {config.createdAt ? new Date(config.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"}
                  </td>
                  <td><OnOff on={config.isActive} /></td>
                  <td>
                    <RowActions>
                      <PowerAction on={config.isActive} disabled={busy} onClick={() => run(() => toggleCartChargeStatus(config._id), "Failed to update status")} />
                      <EditAction label="Edit cart charges" onClick={() => navigate(ap(`cart-charges/edit/${config._id}`))} />
                      <DeleteAction label="Delete cart charges" disabled={busy} onClick={() => remove(config)} />
                    </RowActions>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <PageBar {...pageBar} noun="sets of charges" />
    </div>
  );
}
