import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { MapPin, Send, Package, IndianRupee, Phone } from "lucide-react";
import { Thumb } from "../../../shared/ui/ListBar";
import { Alert, Badge, Button, ErrorState, Modal } from "../../../shared/ui/ui";
import { DriverPage, bigButton, bigButtonLight } from "../layout/DriverPage";
import { OrderCardsLoading } from "./OrderCard";
import { QRCodeSVG } from "qrcode.react";
import {
  getMyDeliveries,
  acceptDelivery,
  rejectDelivery,
  markPickup,
  markOutForDelivery,
  markExchangeReceived,
  getCodPaymentQr,
  markDelivered,
} from "../driverApi";
import { getGoogleMapsEmbedKey } from "../../../shared/api/apiConfig.js";
import { getSafeMapsHref, getSafeTelHref } from "../../../shared/lib/safeUrl.js";
import { isExchangeAssignment, isExchangePickup } from "./assignmentHelpers";
import { anyErrorText } from "../../../shared/api/errorText";

/** How often to look whether the customer has paid while the QR code is shown. */
const PAYMENT_CHECK_MS = 4000;

// The 4 exchange statuses the driver can update (in order).
const DRIVER_EXCHANGE_STATUSES = [
  "EXCHANGE_PICKED",
  "EXCHANGE_RECEIVED",
  "EXCHANGE_SHIPPED",
  "EXCHANGE_DELIVERED",
];
const DRIVER_EXCHANGE_LABELS = {
  EXCHANGE_PICKED: "Picked",
  EXCHANGE_RECEIVED: "Received",
  EXCHANGE_SHIPPED: "Shipped",
  EXCHANGE_DELIVERED: "Delivered",
};

const STATUS_LABELS = {
  ASSIGNED: "New assignment",
  ACCEPTED: "Accepted",
  PICKED_UP: "Picked up",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
};

const EXCHANGE_STATUS_LABELS = {
  ASSIGNED: "New exchange assignment",
  ACCEPTED: "Accepted",
  PICKED_UP: "Picked up",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
};

export default function AssignmentDetails() {
  const { assignmentId } = useParams();
  const navigate = useNavigate();
  const [assignment, setAssignment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  // COD: Cash vs Online flow
  const [codPaymentChoice, setCodPaymentChoice] = useState(null);
  const [qrImageUrl, setQrImageUrl] = useState(null);
  const [qrImageBase64, setQrImageBase64] = useState(null);
  const [showQr, setShowQr] = useState(false);
  // Confirm before accept/reject: 'accept' | 'reject' | null
  const [confirmAction, setConfirmAction] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await getMyDeliveries();
        const list = res?.data ?? res ?? [];
        const found = Array.isArray(list) ? list.find((a) => String(a._id) === String(assignmentId)) : null;
        if (!cancelled) {
          setAssignment(found || null);
          if (!found && list.length >= 0) setError("Assignment not found.");
        }
      } catch (err) {
        if (!cancelled) {
          setError(anyErrorText(err, "Failed to load"));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [assignmentId]);

  const runAction = async (fn, body, options = {}) => {
    if (!assignmentId) return;
        const isMarkDelivered = body?.paymentCollectedMethod !== undefined;
    const isExchangeReceived = options?.successType === "exchangeReceived";
    const isReject = options?.successType === "reject";
    const currentAssignment = assignment; // capture before refetch (delivered/rejected assignments are excluded from getMyDeliveries)
    setActionLoading(true);
    setError("");
    try {
      if (body !== undefined) await fn(assignmentId, body);
      else await fn(assignmentId);
      const res = await getMyDeliveries();
      const list = res?.data ?? res ?? [];
      const updated = Array.isArray(list) ? list.find((a) => String(a._id) === String(assignmentId)) : null;
      const notInList = updated == null; // list.find returns undefined when not found; delivered/rejected are excluded
      setAssignment(updated || null);
      // Rejected assignments are excluded from list; go back to dashboard
      if (isReject && notInList) {
        navigate("/driver/dashboard", { replace: true });
        return;
      }
      // "Exchange Received" also sets assignment to DELIVERED, so it disappears from list; show success
      if (isExchangeReceived) {
        const source = updated || currentAssignment;
        navigate("/driver/delivery-success", {
          state: {
            orderId: source?.order?.orderId ?? source?.orderId ?? "",
            amount: source?.amountToCollect ?? 0,
            isExchange: true,
            isExchangeReceived: true,
          },
          replace: true,
        });
        return;
      }
      // Delivered assignments (regular + exchange) are excluded from getMyDeliveries(), so updated is null/undefined after delivery
      const justDelivered =
        updated?.status === "DELIVERED" ||
        isMarkDelivered ||
        (notInList && currentAssignment?.status === "OUT_FOR_DELIVERY");
      if (justDelivered) {
        const source = updated || currentAssignment;
        const orderId = source?.order?.orderId ?? source?.orderId ?? "";
        const amount = source?.amountToCollect ?? 0;
        const isExchange = isExchangeAssignment(source);
        navigate("/driver/delivery-success", {
          state: { orderId, amount, isExchange },
          replace: true,
        });
        return;
      }
    } catch (err) {
      setError(anyErrorText(err, "Action failed"));
    } finally {
      setActionLoading(false);
    }
  };

  const refreshAssignment = useCallback(async () => {
    if (!assignmentId) return;
    try {
      const res = await getMyDeliveries();
      const list = res?.data ?? res ?? [];
      const found = Array.isArray(list) ? list.find((a) => String(a._id) === String(assignmentId)) : null;
      if (found) {
        setAssignment(found);
      }
    } catch {
      // The next check tries again.
    }
  }, [assignmentId]);

  // Poll for COD online payment received when QR is shown. Stop once payment received to avoid unnecessary API calls.
  const shouldPoll = showQr && assignmentId && assignment?.paymentMode === "COD" && !assignment?.codOnlinePaymentReceived;
  useEffect(() => {
    if (!shouldPoll) return;
    const interval = setInterval(refreshAssignment, PAYMENT_CHECK_MS);
    return () => {
      clearInterval(interval);
    };
  }, [shouldPoll, refreshAssignment, assignmentId]);

  const toHome = () => navigate("/driver/dashboard");

  if (loading) {
    return (
      <DriverPage title="Order details" onBack={toHome}>
        <OrderCardsLoading />
      </DriverPage>
    );
  }

  if (error && !assignment) {
    return (
      <DriverPage title="Order details" onBack={toHome}>
        <ErrorState title="Could not open this order" message={error} />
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
  const statusLabel = isExchange ? (EXCHANGE_STATUS_LABELS[status] || STATUS_LABELS[status] || status) : (STATUS_LABELS[status] || status);

  // Build a single-line address for display and for Google Maps (Get direction)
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

  return (
    <DriverPage
      title={isExchange ? (isPickup ? "Exchange pickup" : "Exchange delivery") : "Order details"}
      detail={`#${orderId}`}
      onBack={() => navigate(-1)}
    >
          {/* Status & type card */}
          <div className="bg-white rounded-xl shadow-card border border-line overflow-hidden">
            <div className="p-4">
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

              {isExchange && (
                <div className="mt-4 pt-4 border-t border-line">
                  <p className="text-[12px] font-semibold text-gray-500 mb-2">
                    Exchange progress
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {DRIVER_EXCHANGE_STATUSES.map((driverStatus) => {
                      const itemStatuses = [...new Set(items.map((it) => (it?.status || "").toUpperCase()).filter(Boolean))];
                      const statusesConsideredDone = {
                        EXCHANGE_PICKED: ["EXCHANGE_PICKED", "EXCHANGE_RECEIVED", "EXCHANGE_SHIPPED", "OUT_FOR_DELIVERY", "EXCHANGE_DELIVERED"],
                        EXCHANGE_RECEIVED: ["EXCHANGE_RECEIVED", "EXCHANGE_SHIPPED", "OUT_FOR_DELIVERY", "EXCHANGE_DELIVERED"],
                        EXCHANGE_SHIPPED: ["EXCHANGE_SHIPPED", "OUT_FOR_DELIVERY", "EXCHANGE_DELIVERED"],
                        EXCHANGE_DELIVERED: ["EXCHANGE_DELIVERED"],
                      };
                      const done = itemStatuses.some((st) => (statusesConsideredDone[driverStatus] || []).includes(st));
                      const current = itemStatuses.some((st) => st === driverStatus) ||
                        (driverStatus === "EXCHANGE_SHIPPED" && itemStatuses.includes("OUT_FOR_DELIVERY"));
                      return (
                        <span
                          key={driverStatus}
                          className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[12px] font-medium ${
                            done
                              ? "bg-brand-100 text-ink"
                              : current
                                ? "bg-brand-600 text-white font-semibold"
                                : "bg-gray-100 text-gray-400"
                          }`}
                        >
                          {DRIVER_EXCHANGE_LABELS[driverStatus]}
                          {done && " ✓"}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Items card */}
          <div className="bg-white rounded-xl shadow-card border border-line overflow-hidden">
            <div className="px-4 py-3 border-b border-line flex items-center gap-2">
              <Package size={18} className="text-gray-600" />
              <h2 className="text-sm font-semibold text-gray-800">Items ({items.length})</h2>
            </div>
            <div className="divide-y divide-line">
              {items.map((item, idx) => {
                const imageUrl = item?.variant?.imageUrl || "";
                const itemKey = item?.sku ? `${item.sku}-${idx}` : `item-${idx}`;
                const lineTotal = ((item?.unitPrice ?? 0) * (item?.quantity ?? 1));
                const productName = item?.variant?.name ?? item?.productName ?? null;
                return (
                  <div key={itemKey} className="flex gap-4 p-4">
                    <Thumb src={imageUrl} name={productName || item?.sku} />
                    <div className="flex-1 min-w-0">
                      {productName && (
                        <p className="text-sm font-medium text-gray-900 line-clamp-2">{productName}</p>
                      )}
                      <p className="text-[12px] text-gray-500 mt-0.5">SKU: {item?.sku ?? "—"}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-[12px] text-gray-500">Qty: {item?.quantity ?? 1}</span>
                        <span className="text-sm font-semibold text-gray-900">₹{lineTotal.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Address card */}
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
            {getGoogleMapsEmbedKey() && deliveryAddressString && (
              <div className="px-4 pb-4">
                <div className="w-full aspect-video rounded-xl overflow-hidden border border-line">
                  <iframe
                    title={isExchange && isPickup ? "Pickup location" : "Delivery location"}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    src={`https://www.google.com/maps/embed/v1/place?key=${getGoogleMapsEmbedKey()}&q=${encodeURIComponent(deliveryAddressString)}`}
                  />
                </div>
              </div>
            )}
            {mapsDirectionUrl ? (
            <div className="px-4 pb-4">
              <a
                href={mapsDirectionUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={bigButton}
              >
                {isExchange && isPickup ? "Get direction (pickup)" : "Get direction"}
                <Send size={16} />
              </a>
            </div>
            ) : null}
          </div>

          {/* Payment summary card */}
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
      {error ? <Alert>{error}</Alert> : null}

      {confirmAction ? (
        <Modal
          size="sm"
          title={`${confirmAction === "accept" ? "Accept" : "Reject"} this ${isExchange ? "exchange" : "order"}?`}
          onClose={() => setConfirmAction(null)}
          footer={
            <>
              <Button variant="secondary" size="lg" onClick={() => setConfirmAction(null)}>No</Button>
              <Button
                variant={confirmAction === "accept" ? "primary" : "danger"}
                size="lg"
                onClick={() => {
                  setConfirmAction(null);
                  if (confirmAction === "accept") runAction(acceptDelivery);
                  else runAction(rejectDelivery, undefined, { successType: "reject" });
                }}
              >
                Yes, {confirmAction}
              </Button>
            </>
          }
        />
      ) : null}

        <div className="sticky bottom-20 space-y-2 rounded-xl border border-line bg-paper p-3 shadow-pop">
          {status === "ASSIGNED" && (
            <>
              <button
                onClick={() => setConfirmAction("accept")}
                disabled={actionLoading}
                className={bigButton}
              >
                {actionLoading ? "Saving…" : isExchange ? "Accept exchange" : "Accept"}
              </button>
              <button
                onClick={() => setConfirmAction("reject")}
                disabled={actionLoading}
                className={bigButtonLight}
              >
                {isExchange ? "Reject exchange" : "Reject"}
              </button>
            </>
          )}
          {status === "ACCEPTED" && (
            <button
              onClick={() => runAction(markPickup)}
              disabled={actionLoading}
              className={bigButton}
            >
              {actionLoading
                ? "Saving…"
                : isExchange && isPickup
                  ? "Exchange Picked"
                  : isExchange
                    ? "Mark pickup"
                    : "Mark Pickup"}
            </button>
          )}
          {status === "PICKED_UP" && isExchange && isPickup && (
            <button
              onClick={() => runAction(markExchangeReceived, undefined, { successType: "exchangeReceived" })}
              disabled={actionLoading}
              className={bigButton}
            >
              {actionLoading ? "Saving…" : "Exchange Received"}
            </button>
          )}
          {status === "PICKED_UP" && (!isExchange || !isPickup) && (
            <button
              onClick={() => runAction(markOutForDelivery)}
              disabled={actionLoading}
              className={bigButton}
            >
              {actionLoading ? "Saving…" : isExchange ? "Exchange Shipped" : "Out for Delivery"}
            </button>
          )}
          {status === "OUT_FOR_DELIVERY" && paymentMode !== "COD" && (
            <button
              onClick={() => runAction(markDelivered)}
              disabled={actionLoading}
              className={bigButton}
            >
              {actionLoading ? "Saving…" : isExchange ? "Exchange Delivered" : "Mark Delivered"}
            </button>
          )}
          {status === "OUT_FOR_DELIVERY" && paymentMode === "COD" && (
            <>
              {codPaymentChoice === null && (
                <div className="space-y-2">
                  <p className="text-[13px] font-medium text-gray-700">Customer paid by?</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCodPaymentChoice("CASH");
                      }}
                      className="flex-1 h-[48px] bg-brand-600 text-white rounded-lg text-[14px] font-semibold"
                    >
                      Cash
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCodPaymentChoice("ONLINE");
                      }}
                      className="flex-1 h-[48px] bg-brand-600 text-white rounded-lg text-[14px] font-semibold"
                    >
                      Online (QR)
                    </button>
                  </div>
                </div>
              )}
              {codPaymentChoice === "CASH" && (
                <button
                  onClick={() => runAction(markDelivered, { paymentCollectedMethod: "CASH" })}
                  disabled={actionLoading}
                  className={bigButton}
                >
                  {actionLoading ? "Saving…" : isExchange ? "Exchange Delivered (Cash)" : "Mark Delivered (Cash)"}
                </button>
              )}
              {codPaymentChoice === "ONLINE" && !showQr && (
                <button
                  onClick={async () => {
                    setActionLoading(true);
                    setError("");
                    try {
                      const res = await getCodPaymentQr(assignmentId);
                      const data = res?.data ?? res ?? {};
                      setQrImageUrl(data.imageUrl);
                      setQrImageBase64(data.imageBase64 || null);
                      setShowQr(true);
                    } catch (err) {
                      setError(anyErrorText(err, "Failed to load QR"));
                    } finally {
                      setActionLoading(false);
                    }
                  }}
                  disabled={actionLoading}
                  className={bigButton}
                >
                  {actionLoading ? "Saving…" : "Show QR to customer"}
                </button>
              )}
              {codPaymentChoice === "ONLINE" && showQr && (
                <div className="space-y-3">
                  <p className="text-[13px] font-medium text-gray-700">Scan QR to pay ₹{amountToCollect.toFixed(2)}</p>
                  {(qrImageUrl || qrImageBase64) && (
                    <div className="flex flex-col items-center gap-3 bg-white p-4 rounded-xl border border-line">
                      {qrImageBase64 ? (
                        <img
                          src={`data:image/png;base64,${qrImageBase64}`}
                          alt="Scan to pay via UPI"
                          className="w-[250px] h-[250px] object-contain bg-white"
                        />
                      ) : (
                        <div className="flex justify-center p-3 bg-white rounded-lg">
                          <QRCodeSVG value={qrImageUrl} size={250} level="M" includeMargin />
                        </div>
                      )}
                      <p className="text-[12px] text-gray-600 text-center">Customer scans with GPay, PhonePe or any UPI app</p>
                    </div>
                  )}
                  {assignment?.codOnlinePaymentReceived ? (
                    <>
                      <p className="text-center text-green-600 font-semibold text-[14px]">Payment received ✓</p>
                      <button
                        onClick={() => {
                          runAction(markDelivered, { paymentCollectedMethod: "ONLINE" });
                        }}
                        disabled={actionLoading}
                        className={bigButton}
                      >
                        {actionLoading ? "Saving…" : isExchange ? "Exchange Delivered" : "Mark Delivered"}
                      </button>
                    </>
                  ) : (
                    <p className="text-center text-gray-500 text-[13px]">Waiting for payment…</p>
                  )}
                </div>
              )}
            </>
          )}
          {(status === "DELIVERED" || status === "REJECTED" || status === "CANCELLED") && (
            <p className="text-center text-gray-500 text-sm">
              {isExchange && status === "DELIVERED" ? "Exchange complete. No actions available." : "No actions available."}
            </p>
          )}
        </div>
    </DriverPage>
  );
}
