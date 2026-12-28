import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Link2, Loader2, Plus, Unlink } from "lucide-react";
import {
  attachCouponToInfluencer,
  detachCouponFromInfluencer,
  getInfluencerAnalytics,
  getInfluencerCouponHistory,
  getInfluencerCoupons,
} from "./influencerCouponsApi";
import { getCoupons } from "../coupons/couponsApi";
import { getInfluencerById } from "./influencersApi";
import { useAdminPanelBasePath } from "../../../../shared/context/AdminPanelBasePathContext";
import { Crumbs } from "../../../../shared/ui/Crumbs";
import { ListActions } from "../../../../shared/ui/ListActions";
import { ListFoot, RefreshButton, TableMessage } from "../wallet/walletUi";
import { usePagedList } from "../wallet/usePagedList";
import { btnOutline, btnPrimary, tableHeadClass } from "../../../../shared/ui/styles";
import { inputClass, tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { apiErrorText as errorText } from "../../../../shared/api/errorText";
import { rupees } from "../../../../shared/lib/formatMoney";

const discountText = (c) => (c.discountType === "PERCENT" ? `${c.discountValue}% off` : `${rupees(c.discountValue)} off`);
const toPage = (items, data, page) => ({
  items: items || [],
  page: data?.page ?? page,
  totalPages: data?.totalPages || 1,
  total: data?.total ?? 0,
});

/** Pick one of the free influencer coupons for this influencer. */
function AttachCoupon({ influencerId, name, onClose, onAttached }) {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    let left = false;
    getCoupons(1, 300, "", "true")
      .then((res) => {
        if (!left) setCoupons((res?.data?.data || []).filter((c) => c.isInfluencer && !c.influencerId));
      })
      .catch((err) => {
        if (!left) setError(errorText(err, "Could not load the coupons."));
      })
      .finally(() => {
        if (!left) setLoading(false);
      });
    return () => {
      left = true;
    };
  }, []);

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return coupons.filter((c) => `${c.code} ${c.description || ""}`.toLowerCase().includes(term));
  }, [coupons, search]);

  const attach = async (coupon) => {
    setBusyId(coupon._id);
    try {
      await attachCouponToInfluencer(coupon._id, influencerId);
      toast.success(`${coupon.code} attached`);
      onAttached();
    } catch (err) {
      toast.error(errorText(err, "Could not attach the coupon"));
      setBusyId("");
    }
  };

  return (
    <div className="text-stone-900">
      <Crumbs title="Attach coupon" detail={name} onBack={onClose} />
      <div className="list-bar flex flex-wrap items-center gap-2">
        <h2 className="shrink-0 text-sm font-bold">Free influencer coupons</h2>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search code or description…"
          aria-label="Search coupons"
          className={`${inputClass} w-[220px]`}
        />
      </div>
      <div className={tableScrollShell}>
        <table className="w-full min-w-[560px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Code</th>
              <th className={thClass}>Description</th>
              <th className={thClass}>Discount</th>
              <th className={`${thClass} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading || error || !rows.length ? (
              <TableMessage
                colSpan={4}
                loading={loading}
                error={error}
                empty={coupons.length ? "No coupons match." : "No free influencer coupons. Create one under Coupons first."}
              />
            ) : (
              rows.map((c) => (
                <tr key={c._id}>
                  <td className="font-semibold text-brand-700">{c.code}</td>
                  <td className="text-stone-700">{c.description || "—"}</td>
                  <td className="whitespace-nowrap">{discountText(c)}</td>
                  <td className="text-right">
                    <button type="button" onClick={() => attach(c)} disabled={Boolean(busyId)} className={btnOutline}>
                      {busyId === c._id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                      ) : (
                        <Link2 className="h-3.5 w-3.5" aria-hidden />
                      )}
                      Attach
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="list-foot flex items-center">
        <p className="text-[12px] text-stone-500">
          {coupons.length ? `Showing ${rows.length} of ${coupons.length} coupons` : ""}
        </p>
      </div>
    </div>
  );
}

/** One influencer's coupons, or the orders placed with them. */
export default function InfluencerCouponManage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const basePath = useAdminPanelBasePath();
  const [name, setName] = useState("");
  const [summary, setSummary] = useState(null);
  const [view, setView] = useState("coupons");
  const [attaching, setAttaching] = useState(false);
  const [busyId, setBusyId] = useState("");
  const isCoupons = view === "coupons";

  const loadSummary = useCallback(async () => {
    try {
      const res = await getInfluencerAnalytics(id);
      setSummary(res?.data || null);
    } catch {
      setSummary(null);
    }
  }, [id]);

  useEffect(() => {
    loadSummary();
    getInfluencerById(id)
      .then((res) => setName(res?.data?.name || res?.data?.data?.name || ""))
      .catch(() => setName(""));
  }, [id, loadSummary]);

  const fetchPage = useCallback(
    async (page, limit) => {
      if (isCoupons) {
        const { data } = await getInfluencerCoupons(id, page, limit);
        return toPage(data?.coupons, data, page);
      }
      const { data } = await getInfluencerCouponHistory(id, page, limit);
      return toPage(data?.usages, data, page);
    },
    [id, isCoupons],
  );
  const { list, setList, loading, error, load, limit, setLimit } = usePagedList(fetchPage);

  const changeView = (next) => {
    // The two lists have different columns, so never draw one with the other's rows.
    setList({ items: [], page: 1, totalPages: 1, total: 0 });
    setView(next);
  };

  const detach = async (coupon) => {
    // The server also clears the coupon's influencer mark, so it turns into an ordinary shop coupon.
    const question = `Detach ${coupon.code} from ${name || "this influencer"}?\n\nIt becomes a normal coupon that customers can use. To stop that, turn it off under Coupons.`;
    if (!window.confirm(question)) return;
    setBusyId(coupon._id);
    try {
      await detachCouponFromInfluencer(coupon._id, id);
      toast.success(`${coupon.code} detached`);
      load(list.items.length === 1 && list.page > 1 ? list.page - 1 : list.page);
      loadSummary();
    } catch (err) {
      toast.error(errorText(err, "Could not detach the coupon"));
    } finally {
      setBusyId("");
    }
  };

  if (attaching) {
    return (
      <AttachCoupon
        influencerId={id}
        name={name}
        onClose={() => setAttaching(false)}
        onAttached={() => {
          setAttaching(false);
          if (isCoupons) load(1);
          else changeView("coupons");
          loadSummary();
        }}
      />
    );
  }

  const empty = loading || error || !list.items.length;

  return (
    <div className="text-stone-900">
      <Crumbs title="Coupons" detail={name} onBack={() => navigate(`${basePath}/influencer`.replace(/\/+/g, "/"))} />
      <div className="list-bar flex flex-wrap items-center gap-2">
        <select value={view} onChange={(e) => changeView(e.target.value)} className={inputClass} aria-label="Show">
          <option value="coupons">Attached coupons</option>
          <option value="usage">Orders with these coupons</option>
        </select>
        {summary ? (
          <p className="flex flex-wrap gap-x-4 text-[12px] text-stone-500">
            <span>
              Times used <b className="text-stone-900">{summary.totalUsage ?? 0}</b>
            </span>
            <span>
              Discount given <b className="text-stone-900">{rupees(summary.totalDiscount)}</b>
            </span>
            <span>
              Sales <b className="text-stone-900">{rupees(summary.totalRevenue)}</b>
            </span>
          </p>
        ) : null}
        <ListActions>
          <RefreshButton
            loading={loading}
            onClick={() => {
              load(list.page);
              loadSummary();
            }}
          />
          <button type="button" onClick={() => setAttaching(true)} className={btnPrimary}>
            <Plus className="h-3.5 w-3.5" aria-hidden />
            Attach coupon
          </button>
        </ListActions>
      </div>

      <div className={tableScrollShell}>
        {isCoupons ? (
          <table className="w-full min-w-[680px] text-left text-[12px]">
            <thead className={tableHeadClass}>
              <tr>
                <th className={thClass}>Code</th>
                <th className={thClass}>Description</th>
                <th className={thClass}>Discount</th>
                <th className={thClass}>Status</th>
                <th className={`${thClass} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {empty ? (
                <TableMessage
                  colSpan={5}
                  loading={loading}
                  error={error}
                  empty="No coupons attached yet. Use Attach coupon to add one."
                />
              ) : (
                list.items.map((c) => (
                  <tr key={c._id}>
                    <td className="font-semibold text-brand-700">{c.code}</td>
                    <td className="max-w-xs truncate text-stone-700">{c.description || "—"}</td>
                    <td className="whitespace-nowrap">{discountText(c)}</td>
                    <td>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[12px] font-semibold ${
                          c.isActive === false ? "bg-canvas-muted text-stone-600" : "bg-success-bg text-success"
                        }`}
                      >
                        {c.isActive === false ? "Inactive" : "Active"}
                      </span>
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => detach(c)}
                        disabled={busyId === c._id}
                        className={`${btnOutline} !text-danger`}
                      >
                        <Unlink className="h-3.5 w-3.5" aria-hidden />
                        Detach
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
                <th className={thClass}>Order</th>
                <th className={thClass}>Customer</th>
                <th className={thClass}>Coupon</th>
                <th className={thClass}>Date</th>
                <th className={`${thClass} text-right`}>Discount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {empty ? (
                <TableMessage
                  colSpan={5}
                  loading={loading}
                  error={error}
                  empty="Nobody has used this influencer's coupons yet."
                />
              ) : (
                list.items.map((u) => (
                  <tr key={u.orderId}>
                    <td className="font-medium">#{u.orderId}</td>
                    <td>
                      <p>{u.userName}</p>
                      <p className="text-[12px] text-stone-500">{u.phoneNumber}</p>
                    </td>
                    <td>{u.couponCode}</td>
                    <td className="whitespace-nowrap text-stone-600">
                      {new Date(u.usedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                    </td>
                    <td className="text-right font-medium text-success">{rupees(u.discountAmount)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      <ListFoot
        list={list}
        limit={limit}
        onLimit={setLimit}
        onPage={load}
        loading={loading}
        noun={isCoupons ? "coupons" : "orders"}
      />
    </div>
  );
}
