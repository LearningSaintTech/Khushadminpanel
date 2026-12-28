import { useCallback, useState } from "react";
import toast from "react-hot-toast";
import { CheckCircle, MapPin, XCircle } from "lucide-react";
import { checkDeliveryByPincode, deleteDelivery, getDeliveries } from "./deliveryApi";
import {
  BarButton,
  CreateButton,
  DeleteAction,
  EditAction,
  ListBar,
  ListError,
  OnOff,
  PageBar,
  RowActions,
  TableMessage,
} from "../../../../shared/ui/ListBar";
import { Button, Input, Modal } from "../../../../shared/ui/ui";
import { useFullList } from "../../../../shared/ui/useFullList";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import Deliveryform from "./DeliveryForm";
import { ACTIVE_OPTIONS as STATUSES } from "../../../../shared/ui/listOptions";
import { rupees } from "../../../../shared/lib/formatMoney";

const TYPE_LABELS = { NORMAL: "Normal", ONE_DAY: "One day", "90_MIN": "90 minutes" };
const TYPES = [{ id: "", label: "All" }, ...Object.entries(TYPE_LABELS).map(([id, label]) => ({ id, label }))];
const UNITS = { DAY: "day", HOUR: "hour", MINUTE: "minute" };

const typeName = (type) => TYPE_LABELS[type] || type || "—";
function durationText({ min, max, unit } = {}) {
  const name = UNITS[unit] || String(unit || "day").toLowerCase();
  const range = min === max ? `${max}` : `${min}–${max}`;
  return `${range} ${name}${Number(max) === 1 ? "" : "s"}`;
}

function discountText(discount) {
  if (!(discount?.value > 0)) return "—";
  const percent = String(discount.type).startsWith("PERCENT");
  const text = percent ? `${discount.value}%` : rupees(discount.value);
  return discount.maxDiscountAmount > 0 ? `${text}, up to ${rupees(discount.maxDiscountAmount)}` : text;
}

const chargeText = (value) => (Number(value || 0) ? rupees(value) : "Free");

async function loadDeliveries() {
  const res = await getDeliveries(undefined, undefined, "", true);
  const data = res?.data ?? res;
  return Array.isArray(data) ? data : data?.data;
}

async function removeOne(id) {
  const res = await deleteDelivery(id);
  if (!(res?.data?.success ?? res?.success)) throw new Error(res?.data?.message || res?.message || "Delete failed");
}

function PincodeCheck({ onClose }) {
  const [pinCode, setPinCode] = useState("");
  const [result, setResult] = useState(null);
  const [checking, setChecking] = useState(false);

  const check = async (event) => {
    event.preventDefault();
    setChecking(true);
    setResult(null);
    try {
      const res = await checkDeliveryByPincode(pinCode);
      setResult(res?.data ?? res ?? null);
    } catch (err) {
      toast.error((typeof err === "string" ? err : err?.message) || "Could not check this pincode");
    } finally {
      setChecking(false);
    }
  };

  const options = result?.deliveryOptions || [];
  return (
    <Modal title="Check a pincode" description="See if we deliver there, and which options the customer gets." onClose={onClose}>
      <form onSubmit={check} className="flex gap-2">
        <Input
          inputMode="numeric"
          maxLength={6}
          value={pinCode}
          placeholder="6-digit pincode"
          aria-label="Pincode"
          onChange={(event) => {
            setPinCode(event.target.value.replace(/\D/g, ""));
            setResult(null);
          }}
        />
        <Button type="submit" loading={checking} disabled={pinCode.length !== 6}>Check</Button>
      </form>
      {result ? (
        <div className="mt-3">
          <p className={`flex items-center gap-2 text-[13px] font-semibold ${result.isServiceable ? "text-success" : "text-danger"}`}>
            {result.isServiceable ? <CheckCircle size={16} aria-hidden /> : <XCircle size={16} aria-hidden />}
            {result.isServiceable ? "We deliver to this pincode" : "We do not deliver to this pincode"}
          </p>
          {options.length ? (
            <ul className="mt-2 max-h-72 divide-y divide-line overflow-y-auto rounded-lg border border-line text-[13px]">
              {options.map((option) => (
                <li key={option._id} className="flex items-center justify-between gap-3 px-3 py-2">
                  <span>
                    <span className="font-medium text-ink">{typeName(option.deliveryType)}</span>
                    <span className="ml-2 text-muted">{durationText(option.deliveryDuration)}</span>
                  </span>
                  <span className="text-right font-semibold tabular-nums">
                    {chargeText(option.deliveryCharge)}
                    {option.discount?.value > 0 ? <span className="block text-[12px] font-normal text-success">{discountText(option.discount)} off</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          ) : result.isServiceable ? (
            <p className="mt-2 text-[13px] text-muted">No delivery option covers this pincode yet.</p>
          ) : null}
        </div>
      ) : null}
    </Modal>
  );
}

export default function Delivery() {
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [picked, setPicked] = useState(() => new Set());
  const [busy, setBusy] = useState(false);
  const [checkOpen, setCheckOpen] = useState(false);
  /** null = the list; { id } = the form, for a new option when id is null. */
  const [form, setForm] = useState(null);
  const match = useCallback(
    (row) => (!type || row.deliveryType === type) && (!status || String(Boolean(row.isActive)) === status),
    [type, status],
  );
  const { shown, loading, error, reload, pageBar } = useFullList({ load: loadDeliveries, match, errorText: "Could not load delivery options" });
  // Only rows on screen can be ticked, so a hidden row is never deleted.
  const view = [type, status, pageBar.page, pageBar.limit].join("|");
  const [pickedView, setPickedView] = useState(view);
  if (pickedView !== view) {
    setPickedView(view);
    setPicked(new Set());
  }

  const remove = async (ids) => {
    if (!window.confirm(ids.length === 1 ? "Delete this delivery option?" : `Delete ${ids.length} delivery options?`)) return;
    setBusy(true);
    let failed = 0;
    let reason = "";
    for (const id of ids) {
      try {
        await removeOne(id);
      } catch (err) {
        failed += 1;
        reason = (typeof err === "string" ? err : err?.message) || "";
      }
    }
    if (failed) toast.error(ids.length === 1 ? reason || "Could not delete" : `${ids.length - failed} deleted, ${failed} failed`);
    else toast.success(ids.length === 1 ? "Deleted" : `${ids.length} deleted`);
    setPicked(new Set());
    setBusy(false);
    reload();
  };

  const toggle = (id) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  if (form) {
    return (
      <Deliveryform
        editId={form.id}
        onCancel={() => setForm(null)}
        onSuccess={() => {
          setForm(null);
          reload();
        }}
      />
    );
  }

  const allPicked = shown.length > 0 && shown.every((row) => picked.has(row._id));
  return (
    <div className="text-stone-900">
      <ListBar
        title="Delivery options"
        fields={[
          { key: "type", label: "Type", type: "select", value: type, options: TYPES },
          { key: "status", label: "Status", type: "select", value: status, options: STATUSES },
        ]}
        onApply={(values) => {
          if (values.type !== undefined) setType(values.type);
          if (values.status !== undefined) setStatus(values.status);
        }}
      >
        <BarButton icon={MapPin} onClick={() => setCheckOpen(true)}>Check pincode</BarButton>
        <CreateButton onClick={() => setForm({ id: null })} />
      </ListBar>
      {picked.size ? (
        <div className="list-bar flex items-center gap-3">
          <p className="mr-auto text-[13px] font-medium">{picked.size} selected</p>
          <Button size="sm" variant="secondary" onClick={() => setPicked(new Set())}>Clear</Button>
          <Button size="sm" variant="danger" loading={busy} onClick={() => remove([...picked])}>Delete selected</Button>
        </div>
      ) : null}
      <ListError>{error}</ListError>
      <div className={tableScrollShell}>
        <table className="w-full min-w-[720px] text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={`${thClass} w-8`}>
                <input
                  type="checkbox"
                  checked={allPicked}
                  onChange={() => setPicked(allPicked ? new Set() : new Set(shown.map((row) => row._id)))}
                  className="h-3.5 w-3.5 accent-brand-600"
                  aria-label="Select all on this page"
                />
              </th>
              <th className={thClass}>Type</th>
              <th className={thClass}>Time</th>
              <th className={thClass}>Charge</th>
              <th className={thClass}>Discount</th>
              <th className={thClass}>Pincodes</th>
              <th className={`${thClass} w-28`}>Status</th>
              <th className={`${thClass} w-24 text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading || !shown.length ? (
              <TableMessage columns={8} loading={loading}>{type || status ? "No delivery option matches." : "No delivery options yet."}</TableMessage>
            ) : (
              shown.map((row) => (
                <tr key={row._id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={picked.has(row._id)}
                      onChange={() => toggle(row._id)}
                      className="h-3.5 w-3.5 accent-brand-600"
                      aria-label={`Select ${typeName(row.deliveryType)}`}
                    />
                  </td>
                  <td className="font-medium text-stone-900">{typeName(row.deliveryType)}</td>
                  <td className="text-stone-600">{durationText(row.deliveryDuration)}</td>
                  <td className="font-medium text-stone-900 tabular-nums">{chargeText(row.deliveryCharge)}</td>
                  <td className="text-stone-600">{discountText(row.discount)}</td>
                  <td className="text-stone-600 tabular-nums">{row.serviceablePincodes?.length ?? "—"}</td>
                  <td><OnOff on={row.isActive} /></td>
                  <td>
                    <RowActions>
                      <EditAction label="Edit delivery option" onClick={() => setForm({ id: row._id })} />
                      <DeleteAction label="Delete delivery option" disabled={busy} onClick={() => remove([row._id])} />
                    </RowActions>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <PageBar {...pageBar} noun="delivery options" />
      {checkOpen ? <PincodeCheck onClose={() => setCheckOpen(false)} /> : null}
    </div>
  );
}
