import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button, EmptyState, ErrorState } from "../../../shared/ui/ui";
import { getExchangeHistory, getOrderHistory, getRejectedHistory } from "../driverApi";
import { DriverPage } from "../layout/DriverPage";
import { formatDeliveredDate } from "./assignmentHelpers";
import { OrderCard, OrderCardsLoading } from "./OrderCard";

const TABS = [
  { id: "orders", label: "Orders", fetch: getOrderHistory, empty: "Orders you deliver show here." },
  { id: "exchange", label: "Exchange", fetch: getExchangeHistory, empty: "Exchanges you complete show here." },
  { id: "rejected", label: "Rejected", fetch: getRejectedHistory, empty: "Orders you reject show here." },
];
const PAGE_SIZE = 20;

export default function OrderHistory() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = TABS.find((t) => t.id === searchParams.get("tab")) || TABS[0];
  const [state, setState] = useState({ tab: "", list: [], page: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const turnRef = useRef(0);
  const load = useCallback(async (page) => {
    const turn = ++turnRef.current;
    setLoading(true);
    setError("");
    try {
      const res = await tab.fetch(page, PAGE_SIZE);
      if (turn !== turnRef.current) return;
      const outer = res?.data ?? res;
      const payload = outer?.data ?? outer;
      const list = Array.isArray(payload?.list) ? payload.list : [];
      setState((prev) => ({ tab: tab.id, list: page > 1 ? [...prev.list, ...list] : list, page, total: payload?.pagination?.total ?? 0 }));
    } catch (err) {
      if (turn === turnRef.current) setError(typeof err === "string" ? err : err?.message || "Please try again.");
    } finally {
      if (turn === turnRef.current) setLoading(false);
    }
  }, [tab]);
  useEffect(() => {
    load(1);
  }, [load]);

  const list = state.tab === tab.id ? state.list : null;

  return (
    <DriverPage title="Order history" tabs={TABS} tab={tab.id} onTab={(id) => setSearchParams(id === "orders" ? {} : { tab: id }, { replace: true })}>
      {error ? (
        <ErrorState title="Could not load the history" message={error} onRetry={() => load(1)} />
      ) : !list ? (
        <OrderCardsLoading />
      ) : list.length ? (
        <div className="space-y-2.5">
          {list.map((a) => {
            const rejected = String(a.status).toUpperCase() === "REJECTED";
            const count = a.items?.length ?? 0;
            return (
              <OrderCard
                key={a._id}
                code={a.orderId ?? a._id?.slice(-8)}
                badges={[rejected ? { label: "Rejected", tone: "danger" } : { label: "Delivered", tone: "success" }]}
                address={[a.order?.address?.city, a.order?.address?.pincode].filter(Boolean).join(", ")}
                note={`${count ? `${count} item${count === 1 ? "" : "s"}, ` : ""}${formatDeliveredDate(rejected ? a.updatedAt : a.deliveredAt)}`}
                amount={a.order?.pricing?.finalPayable ?? a.amountToCollect}
                onClick={() => navigate("/driver/order-detail", { state: { assignment: a } })}
              />
            );
          })}
          {list.length < state.total ? (
            <Button variant="secondary" size="lg" className="w-full" loading={loading} onClick={() => load(state.page + 1)}>Show more</Button>
          ) : null}
        </div>
      ) : (
        <EmptyState title="Nothing here yet" description={tab.empty} />
      )}
    </DriverPage>
  );
}
