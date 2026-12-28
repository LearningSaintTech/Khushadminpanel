import { useNavigate, useLocation } from "react-router-dom";
import { MapPin, Send, Package, IndianRupee, Phone } from "lucide-react";
import { Thumb } from "../../../shared/ui/ListBar";
import { Badge, EmptyState } from "../../../shared/ui/ui";
import { DriverPage, bigButton } from "../layout/DriverPage";
import { getSafeMapsHref, getSafeTelHref } from "../../../shared/lib/safeUrl.js";
import { isExchangeAssignment, isExchangePickup } from "./assignmentHelpers";

const STATUS_LABELS = {
  ASSIGNED: "New assignment",
  ACCEPTED: "Accepted",
  PICKED_UP: "Picked up",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};

function formatDate(dateVal) {
  if (!dateVal) return "—";
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function OrderDetailPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const assignment = location.state?.assignment ?? null;

  if (!assignment) {
    return (
      <DriverPage title="Order details" onBack={() => navigate("/driver/order-history")}>
        <EmptyState title="No order chosen" description="Open an order from your history to see its details." />
      </DriverPage>
    );
  }

  const order = assignment?.order ?? {};
  const address = order?.address ?? {};
  const items = assignment?.items ?? [];
  const status = assignment?.status ?? "";
  const amountToCollect = assignment?.amountToCollect ?? 0;
  const paymentMode = assignment?.paymentMode ?? "COD";
  const isExchange = isExchangeAssignment(assignment);
  const isPickup = isExchange && isExchangePickup(assignment);
  const statusLabel = STATUS_LABELS[status] || status;

  const deliveryAddressParts = [
    address?.fullAddress || address?.addressLine,
    address?.city,
    address?.state,
    address?.pincode ? String(address.pincode).trim() : null,
  ].filter(Boolean);
  const deliveryAddressString = deliveryAddressParts.join(", ") || "";
  const mapsDirectionUrl = getSafeMapsHref(
    deliveryAddressString
      ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(deliveryAddressString)}`
      : "https://www.google.com/maps",
  );

  const orderId = order?.orderId ?? assignment?._id?.slice(-8) ?? "—";
  const deliveredAt = assignment?.deliveredAt;
  const rejectedAt = assignment?.rejectedAt ?? assignment?.updatedAt;

  return (
    <DriverPage title="Order details" detail={`#${orderId}`} onBack={() => navigate(-1)}>
        {/* Status & type */}
        <div className="bg-white rounded-xl shadow-card border border-line p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-gray-800">{statusLabel}</span>
            <div className="flex items-center gap-2">
              {isExchange ? (
                <Badge tone="brand">Exchange</Badge>
              ) : (
                <Badge tone={paymentMode === "COD" ? "warning" : "success"}>{paymentMode === "COD" ? "Collect cash" : "Paid"}</Badge>
              )}
            </div>
          </div>
          {status === "DELIVERED" && deliveredAt && (
            <p className="text-[12px] text-gray-500 mt-2">
              Delivered {formatDate(deliveredAt)}
            </p>
          )}
          {status === "REJECTED" && (
            <p className="text-[12px] text-red-600 mt-2">
              Rejected {rejectedAt ? formatDate(rejectedAt) : ""}
            </p>
          )}
        </div>

        {/* Items */}
        <div className="bg-white rounded-xl shadow-card border border-line overflow-hidden">
          <div className="px-4 py-3 border-b border-line flex items-center gap-2">
            <Package size={18} className="text-gray-600" />
            <h2 className="text-sm font-semibold text-gray-800">Items ({items.length})</h2>
          </div>
          <div className="divide-y divide-line">
            {items.map((item, idx) => {
              const imageUrl = item?.variant?.imageUrl || "";
              const itemKey = item?.sku ? `${item.sku}-${idx}` : `item-${idx}`;
              const lineTotal = (item?.unitPrice ?? 0) * (item?.quantity ?? 1);
              const productName = item?.variant?.name ?? item?.productName ?? null;
              return (
                <div key={itemKey} className="flex gap-4 p-4">
                  <Thumb src={imageUrl} name={productName || item?.sku} />
                  <div className="flex-1 min-w-0">
                    {productName && (
                      <p className="text-sm font-medium text-gray-900 line-clamp-2">
                        {productName}
                      </p>
                    )}
                    <p className="text-[12px] text-gray-500 mt-0.5">SKU: {item?.sku ?? "—"}</p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-[12px] text-gray-500">
                        Qty: {item?.quantity ?? 1}
                      </span>
                      <span className="text-sm font-semibold text-gray-900">
                        ₹{lineTotal.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Address */}
        <div className="bg-white rounded-xl shadow-card border border-line overflow-hidden">
          <div className="px-4 py-3 border-b border-line flex items-center gap-2">
            <MapPin size={18} className="text-gray-600" />
            <h2 className="text-sm font-semibold text-gray-800">
              {isExchange ? (isPickup ? "Pickup from" : "Deliver to") : "Deliver to"}
            </h2>
          </div>
          <div className="p-4 space-y-2">
            <p className="font-semibold text-gray-900">{address?.name || "—"}</p>
            {deliveryAddressString ? (
              <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line wrap-break-word">
                {deliveryAddressString}
              </p>
            ) : (
              <p className="text-sm text-gray-500">—</p>
            )}
            {address?.phone && getSafeTelHref(address.phone) ? (
              <a
                href={getSafeTelHref(address.phone)}
                className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-black"
              >
                <Phone size={14} />
                {address.phone}
              </a>
            ) : null}
          </div>
          {deliveryAddressString && mapsDirectionUrl ? (
            <div className="px-4 pb-4">
              <a
                href={mapsDirectionUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={bigButton}
              >
                Get direction
                <Send size={16} />
              </a>
            </div>
          ) : null}
        </div>

        {/* Payment summary */}
        <div className="bg-white rounded-xl shadow-card border border-line overflow-hidden">
          <div className="px-4 py-3 border-b border-line flex items-center gap-2">
            <IndianRupee size={18} className="text-gray-600" />
            <h2 className="text-sm font-semibold text-gray-800">Payment summary</h2>
          </div>
          <div className="p-4 flex items-center justify-between">
            <span className="text-sm text-gray-600">
              {isExchange
                ? `Exchange ${isPickup ? "pickup" : "delivery"}`
                : paymentMode === "COD"
                  ? "Cash to collect"
                  : "Prepaid"}
            </span>
            <span className="text-lg font-bold text-gray-900">
              {amountToCollect > 0 ? `₹${amountToCollect.toFixed(2)}` : "No payment"}
            </span>
          </div>
        </div>
    </DriverPage>
  );
}
