import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, NumberCards } from "../../../shared/ui/NumberCards";
import { OnOff } from "../../../shared/ui/ListBar";
import { ErrorState } from "../../../shared/ui/ui";
import { getCouponAnalytics } from "../coupons/couponsApi";
import { rupees } from "../coupons/couponText";

export default function InfluencerDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(
    () => getCouponAnalytics().then(
      (res) => {
        setData(res);
        setError("");
      },
      (err) => setError(err.message),
    ),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  if (error) return <ErrorState title="Could not load your numbers" message={error} onRetry={load} />;

  const best = data?.topPerformingCoupons || [];
  const mostUses = Math.max(1, ...best.map((c) => c.usageCount || 0));

  return (
    <div className="space-y-2.5">
      <h1>Dashboard</h1>
      <NumberCards
        loading={!data}
        items={[
          { label: "Sales from my coupons", value: rupees(data?.totalRevenue) },
          { label: "Times used", value: Number(data?.totalUsage || 0).toLocaleString("en-IN") },
          { label: "Discount given", value: rupees(data?.totalDiscountGiven) },
          { label: "Active coupons", value: data?.activeCoupons ?? 0, note: `of ${data?.totalCoupons ?? 0} in total` },
        ]}
      />
      <Card title="Most used coupons" action={<Link to="/influencer/analytics" className="text-[12px] font-semibold text-brand-700 hover:underline">See all results</Link>}>
        {best.length ? (
          <ul className="space-y-3">
            {best.map((coupon) => (
              <li key={coupon.couponId} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-[13px]">
                <span className="flex min-w-0 items-center gap-2 font-semibold text-ink">
                  <span className="truncate">{coupon.couponCode}</span>
                  <OnOff on={coupon.status === "active"} />
                </span>
                <span className="text-muted tabular-nums">{coupon.usageCount} uses, {rupees(coupon.revenue)} sales</span>
                <span className="col-span-2 h-1.5 overflow-hidden rounded-full bg-brand-100">
                  <span className="block h-full rounded-full bg-brand-500" style={{ width: `${((coupon.usageCount || 0) / mostUses) * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-6 text-center text-[13px] text-muted">{data ? "No coupons have been given to you yet." : "Loading…"}</p>
        )}
      </Card>
    </div>
  );
}
