import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { getEarningsCommissions, getEarningsPayouts } from "./earningsApi";
import { Person, Status } from "../community/communityUi";
import { TableMessage } from "../../../../shared/ui/ListBar";
import { usePanelPath, usePeople } from "../community/communityHooks";
import { COMMISSION_LABELS, ROLE_LABELS, earningsPage } from "./earningsShared";
import { StatCard } from "../wallet/walletShared";
import { apiMessage, communityRowId, fmtInr } from "../community/communityShared";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";

const count = async (request, status) => earningsPage(await request({ status, page: 1, limit: 1 })).total;

const EarningsHub = () => {
  const ap = usePanelPath();
  const [data, setData] = useState(null);

  const load = useCallback(async () => {
    try {
      const [payouts, commissions, requested, waiting, available, paidOut, cancelled] = await Promise.all([
        getEarningsPayouts({ status: "requested", page: 1, limit: 20 }),
        getEarningsCommissions({ page: 1, limit: 20 }),
        count(getEarningsPayouts, "requested"),
        count(getEarningsCommissions, "pending_return_window"),
        count(getEarningsCommissions, "available"),
        count(getEarningsCommissions, "paid_out"),
        count(getEarningsCommissions, "cancelled"),
      ]);
      setData({
        payouts: earningsPage(payouts).items,
        commissions: earningsPage(commissions).items,
        counts: { requested, waiting, available, paidOut, cancelled },
      });
    } catch (err) {
      toast.error(apiMessage(err));
      setData({ payouts: [], commissions: [], counts: {} });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const loading = !data;
  const payouts = data?.payouts || [];
  const commissions = data?.commissions || [];
  const people = usePeople([...payouts, ...commissions].map((row) => row.userId));
  const boxes = [
    { to: "earnings/payouts?status=requested", label: "Payout requests", value: data?.counts.requested, sub: "Waiting to be paid", accent: "amber" },
    { to: "earnings/commissions?status=pending_return_window", label: "In return window", value: data?.counts.waiting, sub: "Commissions", accent: "brand" },
    { to: "earnings/commissions?status=available", label: "Available", value: data?.counts.available, sub: "Commissions", accent: "success" },
    { to: "earnings/commissions?status=paid_out", label: "Paid out", value: data?.counts.paidOut, sub: "Commissions", accent: "violet" },
    { to: "earnings/commissions?status=cancelled", label: "Cancelled", value: data?.counts.cancelled, sub: "Commissions" },
  ];

  return (
    <div className="text-stone-900">
      <h1 className="sr-only">Earnings overview</h1>
      <div className="mb-2 grid grid-cols-2 gap-2 lg:grid-cols-5">
        {boxes.map(({ to, value, ...box }, i) => (
          <Link key={to} to={ap(to)} className={i === 4 ? "col-span-2 lg:col-span-1" : ""}>
            <StatCard {...box} value={value ?? "—"} />
          </Link>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
        <div className={tableScrollShell}>
          <table className="w-full text-left text-[12px]">
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Payout requests</th>
                <th className={thClass}>Amount</th>
                <th className={thClass}><span className="sr-only">Open</span></th>
              </tr>
            </thead>
            <tbody>
              {loading || !payouts.length ? (
                <TableMessage columns={3} loading={loading}>No payouts are waiting</TableMessage>
              ) : payouts.map((row) => (
                <tr key={communityRowId(row)} className="border-b border-border/70">
                  <td><Person user={people[row.userId]} id={row.userId} /></td>
                  <td className="font-semibold">{fmtInr(row.amount)}</td>
                  <td className="text-right">
                    <Link className="font-medium text-brand-700 hover:underline" to={ap(`earnings/payouts?id=${communityRowId(row)}`)}>View</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={tableScrollShell}>
          <table className="w-full text-left text-[12px]">
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Latest commissions</th>
                <th className={thClass}>Role</th>
                <th className={thClass}>Amount</th>
                <th className={thClass}>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading || !commissions.length ? (
                <TableMessage columns={4} loading={loading}>No commissions yet</TableMessage>
              ) : commissions.map((row) => (
                <tr key={communityRowId(row)} className="border-b border-border/70">
                  <td><Person user={people[row.userId]} id={row.userId} /></td>
                  <td>{ROLE_LABELS[row.role] || row.role || "—"}</td>
                  <td className="font-semibold">{fmtInr(row.commissionAmount)}</td>
                  <td><Status value={row.status} label={COMMISSION_LABELS[row.status]} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default EarningsHub;
