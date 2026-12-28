import { useEffect, useMemo, useState } from "react";
import { Eye } from "lucide-react";
import { formatDateTime } from "../../../shared/lib/formatDate";
import { IconAction, ListBar, ListError, OnOff, PageBar, RowActions, TableMessage } from "../../../shared/ui/ListBar";
import { NumberCards } from "../../../shared/ui/NumberCards";
import { Modal } from "../../../shared/ui/ui";
import { getCouponAnalytics, getCouponHistory } from "./couponsApi";
import { rupees } from "./couponText";

/** When one coupon was given to this influencer and taken back, with the sales of each period. */
function CouponHistory({ coupon, onClose }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    getCouponHistory(1, 100, coupon.couponId).then(
      (res) => {
        if (!alive) return;
        const list = res?.data?.history || res?.history || [];
        setRows(list.filter((h) => String(h.couponId?._id || h.couponId) === String(coupon.couponId)));
      },
      (err) => alive && setError(err.message),
    );
    return () => {
      alive = false;
    };
  }, [coupon.couponId]);

  return (
    <Modal title={coupon.couponCode} size="xl" onClose={onClose}>
      <NumberCards
        items={[
          { label: "Times used", value: coupon.usageCount },
          { label: "Sales", value: rupees(coupon.revenue) },
          { label: "Discount given", value: rupees(coupon.discountGiven) },
        ]}
      />
      <h3 className="mt-4 mb-2 text-[13px] font-semibold text-ink">When it was yours</h3>
      <ListError>{error}</ListError>
      {error ? null : (
        <div className="overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-left text-[13px] [&_td]:px-3 [&_td]:py-1.5 [&_th]:px-3 [&_th]:py-1.5">
            <thead className="bg-sunken text-[12px] text-muted">
              <tr><th>From</th><th>To</th><th className="text-right">Sales</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows?.length ? rows.map((h) => (
                <tr key={h._id || h.attachedAt}>
                  <td>{formatDateTime(h.attachedAt)}</td>
                  <td>{h.detachedAt ? formatDateTime(h.detachedAt) : "Still yours"}</td>
                  <td className="text-right tabular-nums">{rupees(h.revenue)}</td>
                </tr>
              )) : <TableMessage columns={3} loading={!rows}>Nothing recorded yet.</TableMessage>}
            </tbody>
          </table>
        </div>
      )}
    </Modal>
  );
}

export default function InfluencerCouponAnalytics() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [open, setOpen] = useState(null);

  useEffect(() => {
    let alive = true;
    getCouponAnalytics().then(
      (res) => alive && setData(res),
      (err) => alive && setError(err.message),
    );
    return () => {
      alive = false;
    };
  }, []);

  const rows = useMemo(
    () => (data?.couponBreakdown || []).filter((c) => String(c.couponCode || "").toLowerCase().includes(search.toLowerCase())),
    [data, search],
  );
  const loading = !data && !error;

  return (
    <div>
      <ListBar
        title="Coupon results"
        search={{ value: search, placeholder: "Search code", live: true, onSearch: (text) => { setSearch(text); setPage(1); } }}
      />
      <ListError>{error}</ListError>
      <NumberCards
        loading={!data}
        items={[
          { label: "Sales", value: rupees(data?.totalRevenue) },
          { label: "Times used", value: Number(data?.totalUsage || 0).toLocaleString("en-IN") },
          { label: "Discount given", value: rupees(data?.totalDiscountGiven) },
          { label: "Active coupons", value: data?.activeCoupons ?? 0, note: `of ${data?.totalCoupons ?? 0} in total` },
        ]}
      />
      <div className="list-table overflow-auto">
        <table className="w-full min-w-[34rem] text-left">
          <thead>
            <tr>
              <th>Code</th>
              <th className="text-right">Used</th>
              <th className="text-right">Sales</th>
              <th className="text-right">Discount given</th>
              <th>Status</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {loading || !rows.length ? (
              <TableMessage columns={6} loading={loading}>{search ? "No coupon matches." : "No results yet."}</TableMessage>
            ) : (
              rows.slice((page - 1) * limit, page * limit).map((coupon) => (
                <tr key={coupon.couponId}>
                  <td className="font-semibold text-ink">{coupon.couponCode}</td>
                  <td className="text-right tabular-nums">{coupon.usageCount}</td>
                  <td className="text-right tabular-nums">{rupees(coupon.revenue)}</td>
                  <td className="text-right tabular-nums">{rupees(coupon.discountGiven)}</td>
                  <td><OnOff on={coupon.status === "active"} /></td>
                  <td><RowActions><IconAction icon={Eye} label={`Details of ${coupon.couponCode}`} onClick={() => setOpen(coupon)} /></RowActions></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <PageBar page={page} limit={limit} total={rows.length} noun="coupons" onPage={setPage} onLimit={(n) => { setLimit(n); setPage(1); }} />
      {open ? <CouponHistory coupon={open} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}
