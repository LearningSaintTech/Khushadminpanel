import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getCommunityOrder, getCommunityOrderSummary, listCommunityOrders } from "./communityOrdersApi";
import { PaginationBar } from "../notifications/notificationsShared";
import { authorLabel, communityPageMeta, fmtInr, unwrapCommunityData, CONTENT_TYPES as TYPES } from "./communityShared";
import { formatDateTime as fmtDate } from "../../../../shared/lib/formatDate";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { Facts, RecordPage, RecordSection, Status } from "./communityUi";
import { ListBar, TableMessage } from "../../../../shared/ui/ListBar";
import { useList, usePanelPath, useRecord, useUrlFilters } from "./communityHooks";

const PAGE_SIZE = 20;
const FILTER_KEYS = ["contentType", "contentAuthorId", "contentId", "itemStatus", "paymentStatus", "paymentMode", "from", "to", "search"];
const words = (value) => {
  const text = value.replace(/_/g, " ").toLowerCase();
  return text[0].toUpperCase() + text.slice(1);
};
const ITEM_STATUSES = [
  { id: "", label: "Any status" },
  ...[
    "CREATED", "CONFIRMED", "STITCHING", "PROCESSING", "SHIPPED", "OUT_FOR_DELIVERY", "RTO_IN_TRANSIT", "DELIVERED",
    "CANCELLED", "RETURN_REQUESTED", "RETURN_APPROVED", "RETURN_PICKUP_SCHEDULED", "RETURNED", "REFUNDED",
    "EXCHANGE_REQUESTED", "EXCHANGE_APPROVED", "EXCHANGE_REJECTED", "EXCHANGE_PICKUP_SCHEDULED", "EXCHANGE_OUT_FOR_PICKUP",
    "EXCHANGE_PICKED", "EXCHANGE_RECEIVED", "EXCHANGE_PROCESSING", "EXCHANGE_SHIPPED", "EXCHANGE_OUT_FOR_DELIVERY",
    "EXCHANGE_DELIVERED", "EXCHANGE_COMPLETED",
  ].map((id) => ({ id, label: words(id) })),
];
const PAYMENT_STATUSES = [
  { id: "", label: "Any payment" },
  ...["PENDING", "SUCCESS", "FAILED", "COLLECTED"].map((id) => ({ id, label: words(id) })),
];

const fetchList = async (query) => communityPageMeta(await listCommunityOrders(query));
const fetchRecord = async (id) => unwrapCommunityData(await getCommunityOrder(id));

function OrderRecord({ id, onClose }) {
  const ap = usePanelPath();
  const { record, loading, error } = useRecord(id, fetchRecord);
  const place = [record?.address?.city, record?.address?.state].filter(Boolean).join(", ");
  return (
    <RecordPage title="Order" detail={record?.orderId} loading={loading} error={error} onClose={onClose}>
      {record ? (
        <>
          <RecordSection title="Order">
            <Facts
              items={[
                ["Buyer", authorLabel(record.buyer, record.buyer?.userId)],
                ["Deliver to", record.address?.name || "—"],
                ["Phone", record.address?.phone || "—"],
                ["Place", place || "—"],
                ["Paid by", record.payment?.mode || "—"],
                ["Payment", <Status key="payment" value={record.payment?.status} />],
                ["Order total", record.orderTotal != null ? fmtInr(record.orderTotal) : "—"],
              ]}
            />
          </RecordSection>
          <RecordSection title="Bought from a post or reel">
            {(record.lines || []).length ? (
              <ul className="divide-y divide-border">
                {record.lines.map((line, i) => (
                  <li key={`${line.itemId}-${i}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 first:pt-0">
                    <span className="mr-auto font-medium">{line.name || line.sku || "Item"} × {line.quantity}</span>
                    <Status value={line.status} />
                    <span>{fmtInr(line.revenue)}</span>
                    <Link className="text-brand-700 hover:underline" to={ap(`community/content?id=${line.contentId}`)}>
                      Open the {line.contentType || "post"}
                    </Link>
                    <Link className="text-brand-700 hover:underline" to={ap(`community/users?id=${line.contentAuthorId}`)}>Creator</Link>
                  </li>
                ))}
              </ul>
            ) : <p className="text-stone-500">None</p>}
          </RecordSection>
          <RecordSection title="Everything in the order">
            <ul className="space-y-1.5">
              {(record.allItems || []).map((line, i) => (
                <li key={`${line.sku || line.itemId}-${i}`} className="flex items-center justify-between gap-3">
                  <span>{line.name || line.sku || "Item"} × {line.quantity}</span>
                  <span className="text-stone-500">{line.fromCommunity ? "From a post or reel" : "From the shop"}</span>
                </li>
              ))}
            </ul>
          </RecordSection>
        </>
      ) : null}
    </RecordPage>
  );
}

export default function CommunityOrders() {
  const url = useUrlFilters();
  const [summary, setSummary] = useState(null);
  const filters = {};
  FILTER_KEYS.forEach((key) => {
    if (url.get(key)) filters[key] = url.get(key);
  });
  const filterKey = JSON.stringify(filters);
  const list = useList(fetchList, { ...filters, page: url.page, limit: PAGE_SIZE });

  useEffect(() => {
    let stale = false;
    getCommunityOrderSummary({ ...JSON.parse(filterKey), top: 1 })
      .then((res) => {
        if (!stale) setSummary(unwrapCommunityData(res));
      })
      .catch(() => {
        if (!stale) setSummary(null);
      });
    return () => {
      stale = true;
    };
  }, [filterKey]);

  const id = url.get("id") || url.get("orderId");
  if (id) return <OrderRecord key={id} id={id} onClose={url.close} />;

  const totals = summary?.totals;
  return (
    <div className="text-stone-900">
      <ListBar
        title="Orders from posts and reels"
        search={{
          value: url.get("search"),
          placeholder: "Order ID, phone or name",
          onSearch: (search) => (search === url.get("search") ? list.reload() : url.apply({ search })),
        }}
        onApply={url.apply}
        fields={[
          { key: "contentType", label: "Bought from", type: "select", options: TYPES, value: url.get("contentType") },
          { key: "paymentStatus", label: "Payment", type: "select", options: PAYMENT_STATUSES, value: url.get("paymentStatus").toUpperCase() },
          { key: "itemStatus", label: "Item status", type: "select", wide: true, options: ITEM_STATUSES, value: url.get("itemStatus").toUpperCase() },
          { key: "from", label: "From", type: "date", value: url.get("from") },
          { key: "to", label: "To", type: "date", value: url.get("to") },
          { key: "contentId", type: "link", value: url.get("contentId"), chip: "One post" },
          { key: "contentAuthorId", type: "link", value: url.get("contentAuthorId"), chip: "One creator" },
        ]}
      />
      {totals ? (
        <div className="list-bar flex flex-wrap items-center gap-x-6 gap-y-1 text-[13px] text-stone-600">
          <span>Gross <b className="font-semibold text-stone-900">{fmtInr(totals.grossRevenue)}</b></span>
          <span>Net after cancels and returns <b className="font-semibold text-stone-900">{fmtInr(totals.netRevenue)}</b></span>
          <span>Delivered <b className="font-semibold text-stone-900">{fmtInr(totals.deliveredRevenue)}</b></span>
          <span>Pieces <b className="font-semibold text-stone-900">{totals.units ?? 0}</b></span>
          {(summary.byType || []).map((row) => (
            <span key={row.contentType}>
              Net from {row.contentType}s <b className="font-semibold text-stone-900">{fmtInr(row.netRevenue)}</b>
            </span>
          ))}
        </div>
      ) : null}
      <div className={tableScrollShell}>
        <table className="w-full min-w-[760px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Order</th>
              <th className={thClass}>Buyer</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Payment</th>
              <th className={thClass}>Pieces from posts</th>
              <th className={thClass}>Amount from posts</th>
              <th className={thClass}>Placed</th>
            </tr>
          </thead>
          <tbody>
            {list.loading || !list.items.length ? (
              <TableMessage columns={7} loading={list.loading}>{list.error || "No orders match these filters"}</TableMessage>
            ) : list.items.map((row) => (
              <tr key={row._id || row.orderId} className="cursor-pointer border-b border-border/70" onClick={() => url.open(row.orderId || row._id)}>
                <td><button type="button" className="font-medium text-stone-900 hover:underline">{row.orderId}</button></td>
                <td>
                  <p>{authorLabel(row.buyer, row.buyer?.userId)}</p>
                  {row.address?.city ? <p className="text-[12px] text-stone-500">{row.address.city}</p> : null}
                </td>
                <td><Status value={row.status} /></td>
                <td>
                  <p>{row.payment?.mode || "—"}</p>
                  {row.payment?.status ? <p className="text-[12px] text-stone-500">{words(row.payment.status)}</p> : null}
                </td>
                <td>{row.attributedUnits || 0}</td>
                <td>{fmtInr(row.attributedRevenue)}</td>
                <td className="whitespace-nowrap text-stone-600">{fmtDate(row.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <PaginationBar
        page={url.page}
        totalPages={list.totalPages}
        total={list.total}
        shown={list.items.length}
        pageSize={PAGE_SIZE}
        noun="orders"
        disabled={list.loading}
        onPage={url.setPage}
      />
    </div>
  );
}
