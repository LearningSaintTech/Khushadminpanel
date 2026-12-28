import { useCallback, useEffect, useMemo, useState } from "react";
import { Eye } from "lucide-react";
import { formatOrderDate } from "../../../shared/lib/formatDate";
import { IconAction, ListBar, ListError, OnOff, PageBar, RowActions, TableMessage } from "../../../shared/ui/ListBar";
import { PanelRow } from "../../../shared/ui/SidePanel";
import { Modal } from "../../../shared/ui/ui";
import { getAllCoupons, getCouponById } from "./couponsApi";
import { discountText, rupees, usesText } from "./couponText";

const STATUSES = [
  { id: "", label: "All" },
  { id: "active", label: "Active" },
  { id: "inactive", label: "Inactive" },
];

export default function InfluencerCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [open, setOpen] = useState(null);

  // All of them at once, so search looks through every coupon and not only one page.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const all = [];
        for (let p = 1, pages = 1; p <= pages; p += 1) {
          const res = await getAllCoupons(p, 100);
          all.push(...(res?.coupons || []));
          pages = Math.min(res?.meta?.totalPages || 1, 20);
        }
        if (alive) setCoupons(all);
      } catch (err) {
        if (alive) setError(err.message || "Could not load your coupons");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const shown = useMemo(() => {
    const text = search.toLowerCase();
    return coupons.filter((c) => (!text || String(c.code || "").toLowerCase().includes(text)) && (!status || Boolean(c.isActive) === (status === "active")));
  }, [coupons, search, status]);

  const view = useCallback(async (coupon) => {
    setOpen(coupon);
    try {
      const res = await getCouponById(coupon._id);
      // The person may have closed it, or opened another one, in the meantime.
      if (res?.coupon) setOpen((now) => (now?._id === coupon._id ? { ...now, ...res.coupon } : now));
    } catch {
      // The details from the list stay on screen.
    }
  }, []);

  return (
    <div>
      <ListBar
        title="My coupons"
        search={{ value: search, placeholder: "Search code", live: true, onSearch: (text) => { setSearch(text); setPage(1); } }}
        fields={[{ key: "status", label: "Status", type: "select", value: status, options: STATUSES }]}
        onApply={(values) => {
          setStatus(values.status || "");
          setPage(1);
        }}
      />
      <ListError>{error}</ListError>
      <div className="list-table overflow-auto">
        <table className="w-full min-w-[36rem] text-left">
          <thead>
            <tr>
              <th>Code</th>
              <th>Discount</th>
              <th>Minimum order</th>
              <th>Used</th>
              <th>Status</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {loading || !shown.length ? (
              <TableMessage columns={6} loading={loading}>{coupons.length ? "No coupon matches." : "No coupons have been given to you yet."}</TableMessage>
            ) : (
              shown.slice((page - 1) * limit, page * limit).map((coupon) => (
                <tr key={coupon._id}>
                  <td className="font-semibold text-ink">{coupon.code}</td>
                  <td>{discountText(coupon)}</td>
                  <td>{coupon.minCartValue ? rupees(coupon.minCartValue) : "None"}</td>
                  <td className="tabular-nums">{usesText(coupon)}</td>
                  <td><OnOff on={coupon.isActive} /></td>
                  <td><RowActions><IconAction icon={Eye} label={`View ${coupon.code}`} onClick={() => view(coupon)} /></RowActions></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <PageBar page={page} limit={limit} total={shown.length} noun="coupons" onPage={setPage} onLimit={(n) => { setLimit(n); setPage(1); }} />

      {open ? (
        <Modal title={open.code} onClose={() => setOpen(null)}>
          <dl className="divide-y divide-line">
            <PanelRow label="Discount">{discountText(open)}</PanelRow>
            <PanelRow label="Highest discount">{open.maxDiscountAmount ? rupees(open.maxDiscountAmount) : "No limit"}</PanelRow>
            <PanelRow label="Minimum order">{open.minCartValue ? rupees(open.minCartValue) : "None"}</PanelRow>
            <PanelRow label="Used">{usesText(open)}</PanelRow>
            {open.expiryDate ? <PanelRow label="Ends on">{formatOrderDate(open.expiryDate)}</PanelRow> : null}
            <PanelRow label="Status"><OnOff on={open.isActive} /></PanelRow>
            {open.description ? <PanelRow label="Description">{open.description}</PanelRow> : null}
          </dl>
        </Modal>
      ) : null}
    </div>
  );
}
