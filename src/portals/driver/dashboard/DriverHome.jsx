import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { EmptyState, ErrorState } from "../../../shared/ui/ui";
import { getMyDeliveries } from "../driverApi";
import { DriverPage } from "../layout/DriverPage";
import { buildDeliveryAddress, isExchangeAssignment } from "../orders/assignmentHelpers";
import { OrderCard, OrderCardsLoading } from "../orders/OrderCard";

const STATUS = {
  ASSIGNED: { label: "New", tone: "warning" },
  ACCEPTED: { label: "Accepted", tone: "info" },
  PICKED_UP: { label: "Picked up", tone: "info" },
  OUT_FOR_DELIVERY: { label: "Out for delivery", tone: "success" },
  EXCHANGE_PICKUP_SCHEDULED: { label: "Pickup scheduled", tone: "warning" },
  EXCHANGE_PICKED: { label: "Picked", tone: "info" },
  EXCHANGE_RECEIVED: { label: "Received", tone: "info" },
  EXCHANGE_PROCESSING: { label: "Processing", tone: "info" },
  EXCHANGE_SHIPPED: { label: "To deliver", tone: "warning" },
  EXCHANGE_DELIVERED: { label: "Delivered", tone: "success" },
};

const isNew = (a) => String(a?.status) === "ASSIGNED";

/** The driver's open orders, or with `exchange` their open exchanges. */
export default function DriverHome({ exchange = false }) {
  const navigate = useNavigate();
  const [all, setAll] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getMyDeliveries();
      const list = res?.data ?? res;
      setAll(Array.isArray(list) ? list : []);
      setError("");
    } catch (err) {
      setError(typeof err === "string" ? err : err?.message || "Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const exchanges = (all || []).filter(isExchangeAssignment);
  const orders = (all || []).filter((a) => !isExchangeAssignment(a));
  const shown = exchange ? exchanges : orders;

  return (
    <DriverPage
      title="My deliveries"
      tab={exchange ? "exchange" : "orders"}
      tabs={[
        { id: "orders", label: "Orders", count: orders.filter(isNew).length },
        { id: "exchange", label: "Exchange", count: exchanges.filter(isNew).length },
      ]}
      onTab={(id) => navigate(id === "exchange" ? "/driver/exchange-orders" : "/driver/dashboard")}
      action={
        <button type="button" onClick={load} disabled={loading} aria-label="Refresh" className="grid size-9 place-items-center rounded-full border border-line bg-paper text-ink-soft disabled:opacity-50">
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} aria-hidden />
        </button>
      }
    >
      {error ? (
        <ErrorState title="Could not load your deliveries" message={error} onRetry={load} />
      ) : !all ? (
        <OrderCardsLoading />
      ) : shown.length ? (
        <div className="space-y-2.5">
          {shown.map((a) => {
            const address = a.order?.address ?? {};
            const count = a.items?.length ?? 0;
            const status = (exchange && !isNew(a) && a.items?.[0]?.status) || a.status || "";
            return (
              <OrderCard
                key={a._id}
                code={a.order?.orderId?.slice(-8) || a._id?.slice(-8)}
                badges={[STATUS[status] || { label: status, tone: "neutral" }]}
                address={buildDeliveryAddress(address) || address.fullAddress || address.city}
                note={`${count} item${count === 1 ? "" : "s"}`}
                payment={(a.paymentMode ?? (exchange ? "PREPAID" : "COD")) === "COD" ? "Collect cash" : "Paid"}
                amount={a.amountToCollect}
                onClick={() => navigate(`/driver/assignment/${a._id}`)}
              />
            );
          })}
        </div>
      ) : (
        <EmptyState
          title={exchange ? "No exchanges now" : "No orders now"}
          description="New ones show here when they are given to you. Stay on “Taking orders” to get them."
        />
      )}
    </DriverPage>
  );
}
