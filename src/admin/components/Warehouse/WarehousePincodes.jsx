import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { getPincodes } from "../../apis/Pincodeapi";
import { addWarehousePincodes, deleteWarehousePincode, getWarehousePincodes } from "../../apis/Warehouseapi";
import { Button, Input, Modal } from "../../ui/ui";
import { PageBar, TableMessage } from "../../ui/ListBar";

const LIMIT = 10;
const errorText = (err, fallback) => (typeof err === "string" ? err : err?.response?.data?.message || err?.message) || fallback;

/** Which pincodes one warehouse serves: every pincode we deliver to, with Add or Remove. */
export function WarehousePincodes({ warehouse, onClose }) {
  const [assigned, setAssigned] = useState({ ids: new Set(), codes: new Set() });
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState({ page: 1, search: "" });
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadAssigned = useCallback(async () => {
    const res = await getWarehousePincodes(warehouse.id);
    const found = res?.data?.data ?? res?.data?.pincodes ?? res?.data ?? res;
    const list = Array.isArray(found) ? found : [];
    setAssigned({
      ids: new Set(list.map((p) => p?.pincodeId?._id ?? p?.pincodeId ?? p?._id).filter(Boolean).map(String)),
      codes: new Set(list.map((p) => p?.pincodeId?.pinCode ?? p?.pinCode ?? p?.pincode).filter(Boolean).map(String)),
    });
  }, [warehouse.id]);

  useEffect(() => {
    loadAssigned().catch((err) => toast.error(errorText(err, "Could not load this warehouse's pincodes")));
  }, [loadAssigned]);

  useEffect(() => {
    let current = true;
    setLoading(true);
    getPincodes(query.page, LIMIT, query.search)
      .then((res) => {
        if (!current) return;
        const list = res?.data?.data || [];
        setRows(list);
        setTotal(res?.data?.pagination?.total ?? list.length);
      })
      .catch((err) => current && toast.error(errorText(err, "Could not load pincodes")))
      .finally(() => current && setLoading(false));
    return () => {
      current = false;
    };
  }, [query]);

  // Typing looks the pincode up in the list below.
  useEffect(() => {
    const search = text.trim();
    if (search === query.search) return undefined;
    const timer = setTimeout(() => setQuery({ page: 1, search }), 350);
    return () => clearTimeout(timer);
  }, [text, query.search]);

  const isAssigned = (row) => assigned.ids.has(String(row._id)) || assigned.codes.has(String(row.pinCode));

  const run = async (action, done, fallback) => {
    setBusy(true);
    try {
      await action();
      toast.success(done);
      setText("");
    } catch (err) {
      toast.error(errorText(err, fallback));
    } finally {
      await loadAssigned().catch(() => {});
      setBusy(false);
    }
  };

  const add = (pinCode, pincodeId) =>
    run(() => addWarehousePincodes(warehouse.id, { pinCode, pincodeId }), `${pinCode} added`, "Could not add this pincode");

  const remove = (row) => {
    if (!window.confirm(`Remove pincode ${row.pinCode} from ${warehouse.name}?`)) return;
    run(() => deleteWarehousePincode(warehouse.id, row._id), `${row.pinCode} removed`, "Could not remove this pincode");
  };

  const typed = text.trim();
  return (
    <Modal
      title={`Pincodes for ${warehouse.name}`}
      description={`This warehouse serves ${assigned.codes.size || assigned.ids.size} pincodes.`}
      onClose={onClose}
    >
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          add(typed, rows.find((row) => String(row.pinCode) === typed)?._id);
        }}
      >
        <Input
          inputMode="numeric"
          maxLength={6}
          value={text}
          placeholder="Type a pincode to find or add"
          aria-label="Pincode"
          onChange={(event) => setText(event.target.value.replace(/\D/g, ""))}
        />
        <Button type="submit" loading={busy} disabled={typed.length !== 6 || assigned.codes.has(typed)}>Add</Button>
      </form>
      <div className="mt-3 overflow-hidden rounded-lg border border-line">
        <table className="w-full text-[13px]">
          <tbody className="divide-y divide-line">
            {loading || !rows.length ? (
              <TableMessage columns={2} loading={loading}>
                {typed.length === 6 ? "Not in the list yet. Press Add to add it." : "No pincode matches."}
              </TableMessage>
            ) : (
              rows.map((row) => (
                <tr key={row._id}>
                  <td className="px-3 py-1.5 font-medium tabular-nums">{row.pinCode}</td>
                  <td className="px-3 py-1.5 text-right">
                    {isAssigned(row) ? (
                      <Button size="sm" variant="secondary" disabled={busy} onClick={() => remove(row)}>Remove</Button>
                    ) : (
                      <Button size="sm" disabled={busy} onClick={() => add(row.pinCode, row._id)}>Add</Button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="mt-2">
        <PageBar page={query.page} limit={LIMIT} total={total} loading={loading} noun="pincodes" onPage={(page) => setQuery((prev) => ({ ...prev, page }))} />
      </div>
    </Modal>
  );
}
