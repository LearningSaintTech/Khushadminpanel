import { Link } from "react-router-dom";
import { getEarningsAttribution } from "./earningsApi";
import { ListBar, TableMessage } from "../../../../shared/ui/ListBar";
import { Person, Status } from "../community/communityUi";
import { useList, usePanelPath, usePeople, useUrlFilters } from "../community/communityHooks";
import { COMMISSION_LABELS, ROLE_LABELS } from "./earningsShared";
import { fmtInr, shortId } from "../community/communityShared";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";

/** One row per item on the order, with the commissions it earned. */
const fetchList = async ({ orderId }) => {
  if (!orderId) return { items: [] };
  const res = await getEarningsAttribution({ orderId });
  const order = res?.data ?? res ?? {};
  const left = [...(order.commissions || [])];
  const items = (order.items || []).map((item) => {
    const mine = left.filter((c) => String(c.itemId) === String(item.itemId) && (!c.sku || !item.sku || c.sku === item.sku));
    mine.forEach((c) => left.splice(left.indexOf(c), 1));
    return { ...item, commissions: mine };
  });
  // A commission whose item is no longer on the order still shows.
  left.forEach((c) => items.push({ itemId: c.itemId, sku: c.sku, contentId: c.contentId, commissions: [c] }));
  return { items };
};

const EarningsAttribution = () => {
  const ap = usePanelPath();
  const url = useUrlFilters();
  const orderId = url.get("orderId");
  const list = useList(fetchList, { orderId });
  const people = usePeople(list.items.flatMap((row) => [row.contentAuthorId, ...row.commissions.map((c) => c.beneficiaryUserId)]));

  return (
    <div className="text-stone-900">
      <ListBar
        title="Attribution"
        search={{
          value: orderId,
          placeholder: "Full order ID",
          onSearch: (next) => (next === orderId ? list.reload() : url.apply({ orderId: next })),
        }}
      />
      <div className={tableScrollShell}>
        <table className="w-full min-w-[760px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Item</th>
              <th className={thClass}>Item status</th>
              <th className={thClass}>Bought from</th>
              <th className={thClass}>Post by</th>
              <th className={thClass}>Who earned</th>
            </tr>
          </thead>
          <tbody>
            {list.loading || !list.items.length ? (
              <TableMessage columns={5} loading={list.loading}>
                {list.error || (orderId ? "This order has no items" : "Search an order ID to see who earned from each item")}
              </TableMessage>
            ) : list.items.map((row, i) => (
              <tr key={`${row.itemId}-${i}`} className="border-b border-border/70">
                <td className="font-medium text-stone-900">{row.sku || shortId(row.itemId)}</td>
                <td><Status value={row.status} /></td>
                <td>
                  {row.contentId ? (
                    <Link className="text-brand-700 hover:underline" to={ap(`community/content?id=${row.contentId}`)}>A post or reel</Link>
                  ) : "The shop"}
                </td>
                <td><Person user={people[row.contentAuthorId]} id={row.contentAuthorId} /></td>
                <td>
                  {row.commissions.length ? (
                    <ul className="space-y-1.5">
                      {row.commissions.map((c) => (
                        <li key={c._id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <Person user={people[c.beneficiaryUserId]} id={c.beneficiaryUserId} />
                          <span className="text-stone-500">{ROLE_LABELS[c.role] || c.role}</span>
                          <span className="font-semibold">{fmtInr(c.commissionAmount)}</span>
                          <Status value={c.status} label={COMMISSION_LABELS[c.status]} />
                        </li>
                      ))}
                    </ul>
                  ) : <span className="text-stone-500">Nobody</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default EarningsAttribution;
