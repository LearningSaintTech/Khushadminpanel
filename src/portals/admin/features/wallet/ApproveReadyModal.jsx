import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Button, Modal } from "../../../../shared/ui/ui";
import { approveWalletChange, getReadyWalletChanges } from "./walletApi";
import { fmtInr, fmtNumber } from "./walletLabels";

const amountOf = (row) => (row.walletType === "cash" ? fmtInr(row.amount) : `${fmtNumber(row.amount)} pts`);

function Rows({ rows, note }) {
  return (
    <ul className="divide-y divide-border/60 rounded-lg border border-border">
      {rows.map((row) => (
        <li key={row._id} className="flex items-start justify-between gap-3 px-3 py-2">
          <span className="min-w-0">
            <span className="block font-medium text-ink">{row.userName || row.userPhone || "Customer"}</span>
            <span className="block text-[12px] text-muted">{note(row)}</span>
          </span>
          <span className="shrink-0 font-medium tabular-nums text-ink">{amountOf(row)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Shows which waiting requests pass every check, then approves those one by one. The server checks each again. */
export function ApproveReadyModal({ onClose, onDone }) {
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const [step, setStep] = useState(0);
  const working = step > 0;

  useEffect(() => {
    let live = true;
    getReadyWalletChanges()
      .then((res) => live && setList(res?.data ?? { ready: [], left: [], total: 0 }))
      .catch((err) => live && setError(err?.message || "The requests could not be checked. Try again."));
    return () => { live = false; };
  }, []);

  const ready = list?.ready || [];
  const left = list?.left || [];

  const approveAll = async () => {
    const failed = [];
    for (const [i, row] of ready.entries()) {
      setStep(i + 1);
      try {
        await approveWalletChange(row._id, { checked: true });
      } catch (err) {
        failed.push({ ...row, why: err?.message || "That did not work." });
      }
    }
    const paid = ready.length - failed.length;
    if (paid) toast.success(`${paid} approved. The money is in the wallets.`);
    onDone();
    if (!failed.length) return onClose();
    setList({ ready: [], left: [...failed, ...left], total: 0 });
    setStep(0);
    return undefined;
  };

  return (
    <Modal
      size="lg"
      title="Approve all ready"
      description="Only requests for a returned item that is back, with the right amount and not paid before."
      dismissible={!working}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" disabled={working} onClick={onClose}>{ready.length ? "Cancel" : "Close"}</Button>
          {ready.length ? <Button disabled={working} onClick={approveAll}>{working ? `Approving ${step} of ${ready.length}…` : `Approve ${ready.length} (${fmtInr(list.total)})`}</Button> : null}
        </>
      }
    >
      {error ? <p className="text-danger">{error}</p> : !list ? <p className="text-muted">Checking the requests…</p> : (
        <div className="max-h-[55vh] space-y-4 overflow-y-auto">
          {ready.length ? (
            <section>
              <h3 className="mb-1.5 text-[13px] font-semibold text-ink">Will be paid now ({ready.length})</h3>
              <Rows rows={ready} note={(row) => `${row.orderId}, asked by ${row.requestedByName || row.requestedByRole}`} />
            </section>
          ) : <p>No request is ready to approve.</p>}
          {left.length ? (
            <section>
              <h3 className="mb-1.5 text-[13px] font-semibold text-ink">Stays waiting ({left.length})</h3>
              <Rows rows={left} note={(row) => row.why} />
            </section>
          ) : null}
        </div>
      )}
    </Modal>
  );
}
