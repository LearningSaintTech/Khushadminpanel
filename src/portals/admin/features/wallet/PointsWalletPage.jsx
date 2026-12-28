import { useCallback, useState } from "react";
import { useNavigate } from "react-router-dom";
import { History, Settings } from "lucide-react";
import { useAdminPanelBasePath } from "../../../../shared/context/AdminPanelBasePathContext";
import { getRewardTransactions, getRewardWallets } from "./walletApi";
import { ListActions } from "../../../../shared/ui/ListActions";
import { rowPanelProps } from "../../../../shared/ui/rowPanel";
import { btnIconEdit, btnPrimary, tableHeadClass } from "../../../../shared/ui/styles";
import { thClass, tableScrollShell } from "../../../../shared/lib/classNames";
import { inputClass } from "./walletShared";
import { POINT_TYPES, fmtNumber, fmtWhen, isPointsIn, pointsLabel } from "./walletLabels";
import { usePagedList, useSettled } from "./usePagedList";
import { Change, ListFoot, RefreshButton, TableMessage, ViewSwitch } from "./walletUi";

const VIEWS = [
  ["balances", "Balances"],
  ["tx", "Transactions"],
];

export default function MoneyFeaturesPointsWallet() {
  const navigate = useNavigate();
  const basePath = useAdminPanelBasePath();
  const [view, setView] = useState("balances");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const term = useSettled(search.trim());

  const fetchPage = useCallback(
    (page, limit) =>
      view === "balances"
        ? getRewardWallets(page, limit, term)
        : getRewardTransactions(page, limit, { type, search: term }),
    [view, term, type],
  );
  const { list, setList, loading, error, load, limit, setLimit } = usePagedList(fetchPage);

  const switchView = (next) => {
    if (next === view) return;
    setList((prev) => ({ ...prev, items: [] }));
    setView(next);
  };

  const openCustomer = (row) => {
    if (!row.userId) return;
    navigate(`${basePath}/money-features/points-wallet/customer/${row.userId}`, {
      state: { name: row.userName, phone: row.userPhone },
    });
  };
  const rowProps = (row) => ({
    ...rowPanelProps({
      open: false,
      onToggle: () => openCustomer(row),
      label: `Open ${row.userName || "customer"}`,
    }),
    "aria-expanded": undefined,
  });

  const message = loading || error || !list.items.length;

  return (
    <div className="text-stone-900">
      <div className="list-bar flex flex-wrap items-center gap-2">
        <h1 className="shrink-0">Points wallet</h1>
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
          <select value={type} onChange={(e) => setType(e.target.value)} className={inputClass} aria-label="What happened">
            <option value="">Everything</option>
            {Object.entries(POINT_TYPES).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        ) : null}
        <ListActions>
          <RefreshButton onClick={() => load(list.page)} loading={loading} />
          <button type="button" onClick={() => navigate(`${basePath}/wallet`)} className={btnPrimary}>
            <Settings className="h-3.5 w-3.5" aria-hidden />
            Reward rules
          </button>
        </ListActions>
      </div>

      <div className={tableScrollShell}>
        {view === "balances" ? (
          <table className="w-full min-w-[620px] text-left text-[12px]">
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Customer</th>
                <th className={thClass}>Phone</th>
                <th className={`${thClass} text-right`}>Points</th>
                <th className={thClass}>Last change</th>
                <th className={`${thClass} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {message ? (
                <TableMessage colSpan={5} loading={loading} error={error} empty="No points wallets found." />
              ) : (
                list.items.map((row) => (
                  <tr key={String(row._id)} {...rowProps(row)}>
                    <td className="font-medium text-stone-900">{row.userName || "—"}</td>
                    <td className="text-stone-600">{row.userPhone || "—"}</td>
                    <td className="text-right font-semibold tabular-nums">{fmtNumber(row.points_balance)}</td>
                    <td className="whitespace-nowrap text-stone-600">{fmtWhen(row.updatedAt)}</td>
                    <td className="text-right">
                      <button type="button" onClick={() => openCustomer(row)} className={btnIconEdit} title="History" aria-label={`History of ${row.userName || "customer"}`}>
                        <History size={13} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[680px] text-left text-[12px]">
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Date</th>
                <th className={thClass}>Customer</th>
                <th className={thClass}>What happened</th>
                <th className={`${thClass} text-right`}>Points</th>
                <th className={`${thClass} text-right`}>Points after</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {message ? (
                <TableMessage colSpan={5} loading={loading} error={error} empty="No points transactions found." />
              ) : (
                list.items.map((row) => (
                  <tr key={String(row._id)} {...rowProps(row)}>
                    <td className="whitespace-nowrap text-stone-600">{fmtWhen(row.createdAt)}</td>
                    <td className="font-medium text-stone-900">{row.userName || row.userPhone || "—"}</td>
                    <td className="text-stone-700">{pointsLabel(row.type, row.source)}</td>
                    <td className="text-right">
                      <Change isIn={isPointsIn(row.type)} text={fmtNumber(row.points)} />
                    </td>
                    <td className="text-right text-stone-600 tabular-nums">{fmtNumber(row.points_balance_after)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      <ListFoot list={list} limit={limit} onLimit={setLimit} onPage={load} loading={loading} noun={view === "balances" ? "customers" : "transactions"} />
    </div>
  );
}
