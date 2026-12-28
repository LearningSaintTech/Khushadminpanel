import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { useAdminPanelBasePath } from "../../../../shared/context/AdminPanelBasePathContext";
import { getWalletOverview } from "./walletApi";
import { ListActions } from "../../../../shared/ui/ListActions";
import { cashLabel, fmtInr, fmtNumber, isPointsIn, pointsLabel } from "./walletLabels";
import { RefreshButton } from "./walletUi";

/** How money and points move: where they come from, where they are kept, where they go. */
const FLOWS = [
  {
    keep: ["money-features/cash-wallet", "Cash wallet"],
    from: [
      ["", "Recharge"],
      ["", "Refund"],
      ["gift", "Gift card"],
      ["money-features/refer-earn", "Referral reward"],
    ],
    goes: [["", "Pays for orders"]],
  },
  {
    keep: ["money-features/points-wallet", "Points wallet"],
    from: [["wallet", "Prepaid orders, by the reward rules"]],
    goes: [["money-features/cash-wallet", "Turned into money in the cash wallet"]],
  },
];

const sum = (rows, key) => rows.reduce((total, row) => total + Number(row[key] || 0), 0);

function Figure({ label, value, note }) {
  return (
    <div className="bg-white px-3 py-2.5">
      <p className="text-[12px] text-stone-600">{label}</p>
      <p className="mt-0.5 text-lg font-semibold text-stone-900 tabular-nums">{value}</p>
      {note ? <p className="text-[12px] text-stone-500">{note}</p> : null}
    </div>
  );
}

/** One step of a flow; the parts that have their own page link to it. */
function FlowStep({ title, items, basePath }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="text-[12px] text-stone-500">{title}</p>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {items.map(([to, label]) =>
          to ? (
            <Link
              key={label}
              to={`${basePath}/${to}`}
              className="rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-[13px] font-medium text-brand-800 underline-offset-2 hover:bg-brand-100 hover:underline"
            >
              {label}
            </Link>
          ) : (
            <span key={label} className="rounded-lg border border-border bg-white px-2.5 py-1 text-[13px] text-stone-800">
              {label}
            </span>
          ),
        )}
      </div>
    </div>
  );
}

/** A titled box of rows with a bar behind the share each one has. */
function Breakdown({ title, rows, empty }) {
  const top = Math.max(1, ...rows.map((row) => row.value));
  return (
    <section className="rounded-xl border border-border bg-white p-3 shadow-sm">
      <div className="box-head">
        <h2 className="text-[13px] font-semibold text-stone-900">{title}</h2>
      </div>
      {rows.length ? (
        <ul className="space-y-2.5">
          {rows.map((row) => (
            <li key={row.label}>
              <div className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="text-stone-800">{row.label}</span>
                <span className="shrink-0 font-semibold text-stone-900 tabular-nums">
                  {row.text}
                  <span className="ml-1.5 font-normal text-stone-500">
                    {fmtNumber(row.count)} {row.count === 1 ? "time" : "times"}
                  </span>
                </span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-canvas-muted">
                <div className="h-full rounded-full bg-brand-500" style={{ width: `${(row.value / top) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[12px] text-stone-500">{empty}</p>
      )}
    </section>
  );
}

export default function MoneyFeaturesHub() {
  const basePath = useAdminPanelBasePath();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getWalletOverview();
      setData(res?.data ?? res);
    } catch (err) {
      setError(err?.message || "Could not load the numbers. Try Refresh.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cashRows = data?.last30Days?.cashTransactions ?? [];
  const pointRows = data?.last30Days?.rewardTransactions ?? [];
  const moneyIn = cashRows.filter((row) => row._id?.type === "CREDIT");
  const moneyOut = cashRows.filter((row) => row._id?.type === "DEBIT");
  const cashList = (rows) =>
    rows
      .map((row) => ({
        label: cashLabel(row._id?.source, row._id?.type),
        value: Number(row.amount || 0),
        text: fmtInr(row.amount),
        count: row.count,
      }))
      .sort((a, b) => b.value - a.value);
  const pointList = pointRows
    .map((row) => ({
      label: pointsLabel(row._id?.type, row._id?.source),
      value: Number(row.points || 0),
      text: `${isPointsIn(row._id?.type) ? "+" : "−"}${fmtNumber(row.points)} pts`,
      count: row.count,
    }))
    .sort((a, b) => b.value - a.value);

  const totalPoints = Number(data?.reward?.totalPoints || 0);
  const pointValue = Number(data?.redemptionPolicy?.pointValueInCurrency || 0);
  const show = (value) => (data ? value : loading ? "…" : "—");

  return (
    <div className="space-y-2.5 text-stone-900">
      <section className="overflow-hidden rounded-xl border border-border bg-white shadow-sm">
        <div className="list-bar flex flex-wrap items-center gap-2" style={{ margin: 0, border: 0, borderRadius: 0, boxShadow: "none" }}>
          <h1>Money overview</h1>
          <ListActions>
            <RefreshButton onClick={load} loading={loading} />
          </ListActions>
        </div>
        {error ? <p className="border-t border-border px-3 py-2 text-[12px] text-danger">{error}</p> : null}
        <div className="grid grid-cols-2 gap-px border-t border-border bg-border lg:grid-cols-4">
          <Figure
            label="In customers' wallets"
            value={show(fmtInr(data?.cash?.totalBalanceInr))}
            note={data ? `${fmtNumber(data.cash?.walletsWithBalance)} of ${fmtNumber(data.cash?.totalWallets)} wallets have money` : ""}
          />
          <Figure label="Added in 30 days" value={show(fmtInr(sum(moneyIn, "amount")))} note={data ? `${fmtNumber(sum(moneyIn, "count"))} entries` : ""} />
          <Figure label="Taken out in 30 days" value={show(fmtInr(sum(moneyOut, "amount")))} note={data ? `${fmtNumber(sum(moneyOut, "count"))} entries` : ""} />
          <Figure
            label="Points held"
            value={show(fmtNumber(totalPoints))}
            note={data ? `${pointValue ? `Worth ${fmtInr(totalPoints * pointValue)}, ` : ""}${fmtNumber(data.reward?.walletsWithPoints)} customers` : ""}
          />
        </div>
      </section>

      {data ? (
        <div className="grid gap-2.5 lg:grid-cols-3">
          <Breakdown title="Money added, last 30 days" rows={cashList(moneyIn)} empty="No money added in the last 30 days." />
          <Breakdown title="Money taken out, last 30 days" rows={cashList(moneyOut)} empty="No money taken out in the last 30 days." />
          <Breakdown title="Points, last 30 days" rows={pointList} empty="No points activity in the last 30 days." />
        </div>
      ) : null}

      <section className="rounded-xl border border-border bg-white p-3 shadow-sm">
        <div className="box-head">
          <h2 className="text-[13px] font-semibold text-stone-900">How money and points move</h2>
        </div>
        <div className="space-y-3">
          {FLOWS.map(({ keep, from, goes }) => (
            <div key={keep[1]} className="flex flex-col gap-2 border-border not-last:border-b not-last:pb-3 sm:flex-row sm:items-center sm:gap-3">
              <FlowStep title="Comes from" items={from} basePath={basePath} />
              <ChevronRight className="h-4 w-4 shrink-0 rotate-90 text-stone-400 sm:rotate-0" aria-hidden />
              <FlowStep title="Kept in" items={[keep]} basePath={basePath} />
              <ChevronRight className="h-4 w-4 shrink-0 rotate-90 text-stone-400 sm:rotate-0" aria-hidden />
              <FlowStep title="Then" items={goes} basePath={basePath} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
