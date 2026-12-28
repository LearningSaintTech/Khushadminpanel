import { Fragment, useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Download, History, Pencil } from "lucide-react";
import { useAdminPanelBasePath } from "../../../../shared/context/AdminPanelBasePathContext";
import { getCashTransactions, getCashWallets } from "./walletApi";
import { ListActions } from "../../../../shared/ui/ListActions";
import { rowPanelProps } from "../../../../shared/ui/rowPanel";
import { btnIconEdit, btnOutline, tableHeadClass } from "../../../../shared/ui/styles";
import { thClass, tableScrollShell } from "../../../../shared/lib/classNames";
import { inputClass } from "./walletShared";
import { WalletAdjustPanel } from "./WalletAdjustPanel";
import { CASH_SOURCES, SENT_FOR_APPROVAL, cashLabel, fmtInr, fmtWhen, statusNote } from "./walletLabels";
import { usePagedList, useSettled } from "./usePagedList";
import { Change, ListFoot, RefreshButton, TableMessage, ViewSwitch } from "./walletUi";
import { exportCashTransactions } from "./walletTransactionExport";

const VIEWS = [
  ["wallets", "Balances"],
  ["tx", "Transactions"],
];

export default function MoneyFeaturesCashWallet() {
  const navigate = useNavigate();
  const basePath = useAdminPanelBasePath();
  const [view, setView] = useState("wallets");
  const [search, setSearch] = useState("");
  const [source, setSource] = useState("");
  const [type, setType] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [exporting, setExporting] = useState(false);
  const term = useSettled(search.trim());

  const fetchPage = useCallback(
    (page, limit) =>
      view === "wallets"
        ? getCashWallets(page, limit, term)
        : getCashTransactions(page, limit, { source, type, search: term }),
    [view, term, source, type],
  );
  const { list, setList, loading, error, load, limit, setLimit } = usePagedList(fetchPage);

  const switchView = (next) => {
    if (next === view) return;
    setEditingId(null);
    setList((prev) => ({ ...prev, items: [] }));
    setView(next);
  };

  const openCustomer = (row) => {
    if (!row.userId) return;
    navigate(`${basePath}/money-features/cash-wallet/customer/${row.userId}`, {
      state: { name: row.userName, phone: row.userPhone },
    });
  };

  const download = async () => {
    setExporting(true);
    try {
      const { filename, count } = await exportCashTransactions({ source, type, search: term });
      toast.success(`Downloaded ${count} transaction${count === 1 ? "" : "s"} as ${filename}`);
    } catch (err) {
      toast.error(err?.message || "Could not download the transactions");
    } finally {
      setExporting(false);
    }
  };

  const onAdjusted = () => toast.success(SENT_FOR_APPROVAL, { duration: 6000 });

  const message = loading || error || !list.items.length;

  return (
    <div className="text-stone-900">
      <div className="list-bar flex flex-wrap items-center gap-2">
        <h1 className="shrink-0">Cash wallet</h1>
        <ViewSwitch options={VIEWS} value={view} onChange={switchView} />
        <input
          type="search"
          placeholder="Name, phone or email…"
          aria-label="Search customers"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`${inputClass} w-[220px]`}
        />
        {view === "tx" ? (
          <>
            <select value={source} onChange={(e) => setSource(e.target.value)} className={inputClass} aria-label="What happened">
              <option value="">Everything</option>
              {Object.entries(CASH_SOURCES).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            <select value={type} onChange={(e) => setType(e.target.value)} className={inputClass} aria-label="Money in or out">
              <option value="">In and out</option>
              <option value="CREDIT">Money in</option>
              <option value="DEBIT">Money out</option>
            </select>
          </>
        ) : null}
        <ListActions>
          <RefreshButton onClick={() => load(list.page)} loading={loading} />
          {view === "tx" ? (
            <button type="button" disabled={exporting || loading} onClick={download} className={btnOutline} title="Download everything that matches the filters">
              <Download className="h-3.5 w-3.5" aria-hidden />
              {exporting ? "Preparing…" : "Download"}
            </button>
          ) : null}
        </ListActions>
      </div>

      <div className={tableScrollShell}>
        {view === "wallets" ? (
          <table className="w-full min-w-[620px] text-left text-[12px]">
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Customer</th>
                <th className={thClass}>Phone</th>
                <th className={`${thClass} text-right`}>Balance</th>
                <th className={thClass}>Last change</th>
                <th className={`${thClass} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {message ? (
                <TableMessage colSpan={5} loading={loading} error={error} empty="No wallets found." />
              ) : (
                list.items.map((row) => {
                  const id = String(row.userId || "");
                  const editing = editingId === id;
                  return (
                    <Fragment key={String(row._id)}>
                      <tr
                        {...rowPanelProps({
                          open: editing,
                          onToggle: () => openCustomer(row),
                          label: `Open ${row.userName || "customer"}`,
                        })}
                        aria-expanded={undefined}
                      >
                        <td className="font-medium text-stone-900">{row.userName || "—"}</td>
                        <td className="text-stone-600">{row.userPhone || "—"}</td>
                        <td className="text-right font-semibold tabular-nums">{fmtInr(row.balance)}</td>
                        <td className="whitespace-nowrap text-stone-600">{fmtWhen(row.updatedAt)}</td>
                        <td className="text-right whitespace-nowrap">
                          <span className="inline-flex gap-1">
                            <button type="button" onClick={() => openCustomer(row)} className={btnIconEdit} title="History" aria-label={`History of ${row.userName || "customer"}`}>
                              <History size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(editing ? null : id)}
                              className={btnIconEdit}
                              title={editing ? "Close" : "Change balance"}
                              aria-label={`Change balance of ${row.userName || "customer"}`}
                              aria-expanded={editing}
                            >
                              <Pencil size={13} />
                            </button>
                          </span>
                        </td>
                      </tr>
                      {editing ? (
                        <tr>
                          <td colSpan={5} className="bg-canvas-muted/50">
                            <div className="sticky left-3 max-w-[calc(100vw-3.25rem)]">
                              <WalletAdjustPanel row={row} onClose={() => setEditingId(null)} onSuccess={onAdjusted} />
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[720px] text-left text-[12px]">
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Date</th>
                <th className={thClass}>Customer</th>
                <th className={thClass}>What happened</th>
                <th className={`${thClass} text-right`}>Amount</th>
                <th className={`${thClass} text-right`}>Balance after</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {message ? (
                <TableMessage colSpan={5} loading={loading} error={error} empty="No transactions found." />
              ) : (
                list.items.map((row) => (
                  <tr
                    key={String(row._id)}
                    {...rowPanelProps({
                      open: false,
                      onToggle: () => openCustomer(row),
                      label: `Open ${row.userName || "customer"}`,
                    })}
                    aria-expanded={undefined}
                  >
                    <td className="whitespace-nowrap text-stone-600">{fmtWhen(row.createdAt)}</td>
                    <td className="font-medium text-stone-900">{row.userName || row.userPhone || "—"}</td>
                    <td className="text-stone-700">
                      {cashLabel(row.transaction_source, row.type)}
                      {row.transaction_source === "ADMIN_ADJUSTMENT" && row.description ? (
                        <span className="text-stone-500"> · {row.description}</span>
                      ) : null}
                    </td>
                    <td className="text-right">
                      <Change isIn={row.type === "CREDIT"} text={fmtInr(row.amount)} status={row.status} />
                    </td>
                    <td className="text-right text-stone-600 tabular-nums">
                      {statusNote(row.status) ? "—" : fmtInr(row.balance_after_transaction)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      <ListFoot list={list} limit={limit} onLimit={setLimit} onPage={load} loading={loading} noun={view === "wallets" ? "wallets" : "transactions"} />
    </div>
  );
}
