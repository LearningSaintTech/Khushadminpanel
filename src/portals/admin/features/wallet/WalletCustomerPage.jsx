import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Download, Pencil } from "lucide-react";
import { useAdminPanelBasePath } from "../../../../shared/context/AdminPanelBasePathContext";
import { getCashTransactions, getCashWallets, getRewardTransactions, getRewardWallets } from "./walletApi";
import { Crumbs } from "../../../../shared/ui/Crumbs";
import { ListActions } from "../../../../shared/ui/ListActions";
import { btnOutline, btnPrimary, tableHeadClass } from "../../../../shared/ui/styles";
import { thClass, tableScrollShell } from "../../../../shared/lib/classNames";
import { WalletAdjustPanel } from "./WalletAdjustPanel";
import {
  SENT_FOR_APPROVAL,
  cashLabel,
  fmtInr,
  fmtNumber,
  fmtWhen,
  isPointsIn,
  pointsLabel,
  statusNote,
} from "./walletLabels";
import { Change, TableMessage, ViewSwitch } from "./walletUi";
import { exportCashTransactions } from "./walletTransactionExport";

const PAGE = 50;
const NONE = { items: [], total: 0, page: 0, more: false, failed: false };
const VIEWS = [
  ["all", "Everything"],
  ["cash", "Wallet"],
  ["points", "Points"],
];
const time = (row) => new Date(row.createdAt || 0).getTime();

async function nextPage(fetcher, userId, current) {
  const page = current.page + 1;
  const res = await fetcher(page, PAGE, { userId });
  const data = res?.data ?? res;
  return {
    items: [...current.items, ...(data?.items ?? [])],
    total: data?.total ?? 0,
    page,
    more: page < (data?.totalPages ?? 1),
    failed: false,
  };
}

/** The customer's row in a balances list, found by phone because the list has no search by id. */
async function findWallet(fetcher, userId, phone) {
  const digits = String(phone || "").replace(/\D/g, "").slice(-10);
  if (digits.length < 10) return null;
  const res = await fetcher(1, 20, digits);
  const data = res?.data ?? res;
  return (data?.items ?? []).find((row) => String(row.userId) === String(userId)) || null;
}

/** One customer's wallet and points on one page, newest first. */
export default function WalletCustomer({ from }) {
  const { userId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const basePath = useAdminPanelBasePath();
  const [cash, setCash] = useState(NONE);
  const [points, setPoints] = useState(NONE);
  const [balance, setBalance] = useState({ cash: null, points: null });
  const [who, setWho] = useState({ name: state?.name || "", phone: state?.phone || "" });
  const [view, setView] = useState("all");
  const [loading, setLoading] = useState(true);
  const [adjusting, setAdjusting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const knownPhone = state?.phone;

  const load = useCallback(async () => {
    setLoading(true);
    const settle = (promise) => promise.catch(() => ({ ...NONE, failed: true }));
    const [c, p] = await Promise.all([
      settle(nextPage(getCashTransactions, userId, NONE)),
      settle(nextPage(getRewardTransactions, userId, NONE)),
    ]);
    const known = c.items[0] || p.items[0];
    const phone = known?.userPhone || knownPhone;
    const [cashRow, pointsRow] = await Promise.all([
      findWallet(getCashWallets, userId, phone).catch(() => null),
      findWallet(getRewardWallets, userId, phone).catch(() => null),
    ]);
    const lastDone = c.items.find((row) => !statusNote(row.status));
    setCash(c);
    setPoints(p);
    setBalance({
      cash: cashRow?.balance ?? lastDone?.balance_after_transaction ?? null,
      points: pointsRow?.points_balance ?? p.items[0]?.points_balance_after ?? null,
    });
    const named = known || cashRow || pointsRow;
    if (named) setWho({ name: named.userName || "", phone: named.userPhone || "" });
    setLoading(false);
  }, [userId, knownPhone]);

  useEffect(() => {
    load();
  }, [load]);

  const rows = useMemo(() => {
    const all = [
      ...cash.items.map((row) => ({ ...row, kind: "cash" })),
      ...points.items.map((row) => ({ ...row, kind: "points" })),
    ].sort((a, b) => time(b) - time(a));
    if (view !== "all") return all.filter((row) => row.kind === view);
    // While one side still has older entries to load, stop where it stops, so nothing is missing in between.
    const limits = [cash, points].filter((side) => side.more).map((side) => time(side.items.at(-1)));
    const cutoff = limits.length ? Math.max(...limits) : -Infinity;
    return all.filter((row) => time(row) >= cutoff);
  }, [cash, points, view]);

  const hasMore = (view !== "points" && cash.more) || (view !== "cash" && points.more);
  const total = (view === "points" ? 0 : cash.total) + (view === "cash" ? 0 : points.total);
  const failed = [cash.failed && "wallet", points.failed && "points"].filter(Boolean);

  const showOlder = async () => {
    setLoading(true);
    try {
      const [c, p] = await Promise.all([
        view !== "points" && cash.more ? nextPage(getCashTransactions, userId, cash) : cash,
        view !== "cash" && points.more ? nextPage(getRewardTransactions, userId, points) : points,
      ]);
      setCash(c);
      setPoints(p);
    } catch (err) {
      toast.error(err?.message || "Could not load older entries");
    } finally {
      setLoading(false);
    }
  };

  const download = async () => {
    setExporting(true);
    try {
      const { count } = await exportCashTransactions({ userId, userLabel: who.name || userId });
      toast.success(`Downloaded ${count} wallet transaction${count === 1 ? "" : "s"}`);
    } catch (err) {
      toast.error(err?.message || "Could not download the transactions");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="text-stone-900">
      <Crumbs title={who.name || who.phone || "Customer"} onBack={() => navigate(`${basePath}/money-features/${from}`)} />
      <div className="list-bar flex flex-wrap items-center gap-x-4 gap-y-2">
        <ViewSwitch options={VIEWS} value={view} onChange={setView} />
        <p className="text-[12px] text-stone-600">
          Wallet{" "}
          <span className="ml-0.5 text-sm font-semibold text-stone-900 tabular-nums">
            {balance.cash == null ? "—" : fmtInr(balance.cash)}
          </span>
        </p>
        <p className="text-[12px] text-stone-600">
          Points{" "}
          <span className="ml-0.5 text-sm font-semibold text-stone-900 tabular-nums">
            {balance.points == null ? "—" : fmtNumber(balance.points)}
          </span>
        </p>
        {who.phone ? <p className="text-[12px] text-stone-600">{who.phone}</p> : null}
        <ListActions>
          <button type="button" disabled={exporting || !cash.items.length} onClick={download} className={btnOutline} title="Download the wallet transactions">
            <Download className="h-3.5 w-3.5" aria-hidden />
            {exporting ? "Preparing…" : "Download"}
          </button>
          <button type="button" disabled={loading || cash.failed} onClick={() => setAdjusting((open) => !open)} aria-expanded={adjusting} className={btnPrimary}>
            <Pencil className="h-3.5 w-3.5" aria-hidden />
            Change balance
          </button>
        </ListActions>
      </div>

      {adjusting ? (
        <div>
          <WalletAdjustPanel
            row={{ userId, userName: who.name, userPhone: who.phone, balance: balance.cash }}
            onClose={() => setAdjusting(false)}
            onSuccess={() => toast.success(SENT_FOR_APPROVAL, { duration: 6000 })}
          />
        </div>
      ) : null}
      {!loading && failed.length === 1 ? (
        <p className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-[12px] text-stone-800">
          The {failed[0]} entries could not be loaded, so this list is not complete.
        </p>
      ) : null}

      <div className={tableScrollShell}>
        <table className="w-full min-w-[640px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Date</th>
              <th className={thClass}>What happened</th>
              <th className={thClass}>In</th>
              <th className={`${thClass} text-right`}>Change</th>
              <th className={`${thClass} text-right`}>Balance after</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.length ? (
              rows.map((row) => {
                const isCash = row.kind === "cash";
                return (
                  <tr key={`${row.kind}-${row._id}`}>
                    <td className="whitespace-nowrap text-stone-600">{fmtWhen(row.createdAt)}</td>
                    <td className="text-stone-900">
                      {isCash ? cashLabel(row.transaction_source, row.type) : pointsLabel(row.type, row.source)}
                      {(isCash ? row.transaction_source === "ADMIN_ADJUSTMENT" : row.source === "ADMIN") && row.description ? (
                        <span className="text-stone-500"> · {row.description}</span>
                      ) : null}
                    </td>
                    <td className="text-stone-600">{isCash ? "Wallet" : "Points"}</td>
                    <td className="text-right">
                      {isCash ? (
                        <Change isIn={row.type === "CREDIT"} text={fmtInr(row.amount)} status={row.status} />
                      ) : (
                        <Change isIn={isPointsIn(row.type)} text={`${fmtNumber(row.points)} pts`} />
                      )}
                    </td>
                    <td className="text-right text-stone-600 tabular-nums">
                      {!isCash
                        ? `${fmtNumber(row.points_balance_after)} pts`
                        : statusNote(row.status)
                          ? "—"
                          : fmtInr(row.balance_after_transaction)}
                    </td>
                  </tr>
                );
              })
            ) : (
              <TableMessage
                colSpan={5}
                loading={loading}
                error={failed.length === 2 ? "Could not load this customer's entries." : ""}
                empty="Nothing here yet."
              />
            )}
          </tbody>
        </table>
      </div>
      <div className="list-foot flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12px] text-stone-500">
          {rows.length ? `Showing ${rows.length} of ${total} entries` : ""}
        </p>
        {hasMore ? (
          <button type="button" disabled={loading} onClick={showOlder} className={btnOutline}>
            {loading ? "Loading…" : "Show older"}
          </button>
        ) : null}
      </div>
    </div>
  );
}
