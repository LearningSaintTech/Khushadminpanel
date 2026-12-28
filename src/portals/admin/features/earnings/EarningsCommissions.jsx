import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Loader2, Play } from "lucide-react";
import { getEarningsCommissions, settleEarnings } from "./earningsApi";
import { PaginationBar } from "../notifications/notificationsShared";
import { ListBar, TableMessage } from "../../../../shared/ui/ListBar";
import { Person, Status } from "../community/communityUi";
import { useList, usePanelPath, usePeople, useUrlFilters } from "../community/communityHooks";
import { COMMISSION_LABELS, ROLE_LABELS, earningsPage } from "./earningsShared";
import { apiMessage, communityRowId, fmtInr } from "../community/communityShared";
import { btnPrimary, tableHeadClass } from "../../../../shared/ui/styles";
import { formatDateTime as fmtDate } from "../../../../shared/lib/formatDate";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";

const PAGE_SIZE = 20;
const options = (all, labels) => [{ id: "", label: all }, ...Object.entries(labels).map(([id, label]) => ({ id, label }))];
const FILTER_KEYS = ["orderId", "status", "role", "userId", "from", "to"];

const fetchList = async (query) => earningsPage(await getEarningsCommissions(query));

const EarningsCommissions = () => {
  const ap = usePanelPath();
  const url = useUrlFilters();
  const query = { page: url.page, limit: PAGE_SIZE };
  FILTER_KEYS.forEach((key) => {
    if (url.get(key)) query[key] = url.get(key);
  });
  const list = useList(fetchList, query);
  const people = usePeople(list.items.map((row) => row.userId));
  const [settling, setSettling] = useState(false);

  const settle = async () => {
    if (!window.confirm("Make every commission whose return window has ended available for payout?")) return;
    setSettling(true);
    try {
      const res = await settleEarnings();
      const done = (res?.data ?? res)?.settled;
      toast.success(done == null ? "Settled" : `${done} commissions are now available`);
      list.reload();
    } catch (err) {
      toast.error(apiMessage(err));
    } finally {
      setSettling(false);
    }
  };

  return (
    <div className="text-stone-900">
      <ListBar
        title="Commissions"
        search={{
          value: url.get("orderId"),
          placeholder: "Full order ID",
          onSearch: (orderId) => (orderId === url.get("orderId") ? list.reload() : url.apply({ orderId })),
        }}
        onApply={url.apply}
        fields={[
          { key: "status", label: "Status", type: "select", options: options("All statuses", COMMISSION_LABELS), value: url.get("status") },
          { key: "role", label: "Earned as", type: "select", options: options("Anyone", ROLE_LABELS), value: url.get("role") },
          { key: "from", label: "From", type: "date", value: url.get("from") },
          { key: "to", label: "To", type: "date", value: url.get("to") },
          { key: "userId", label: "User ID", type: "text", wide: true, value: url.get("userId") },
        ]}
      >
        <button type="button" disabled={settling} className={btnPrimary} onClick={settle} title="Settle commissions whose return window has ended">
          {settling ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Play className="h-3.5 w-3.5" aria-hidden />}
          Settle now
        </button>
      </ListBar>
      <div className={tableScrollShell}>
        <table className="w-full min-w-[900px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Earned by</th>
              <th className={thClass}>Item sold</th>
              <th className={thClass}>Order</th>
              <th className={thClass}>Sale</th>
              <th className={thClass}>Commission</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Date</th>
            </tr>
          </thead>
          <tbody>
            {list.loading || !list.items.length ? (
              <TableMessage columns={7} loading={list.loading}>{list.error || "No commissions match these filters"}</TableMessage>
            ) : list.items.map((row) => (
              <tr key={communityRowId(row)} className="border-b border-border/70">
                <td>
                  <Person user={people[row.userId]} id={row.userId} />
                </td>
                <td>
                  <p className="max-w-[16rem] truncate">{row.item?.name || row.sku || "—"}</p>
                  {row.contentId ? (
                    <Link className="text-brand-700 hover:underline" to={ap(`community/content?id=${row.contentId}`)}>From this post</Link>
                  ) : null}
                </td>
                <td>
                  <Link className="text-brand-700 hover:underline" to={ap(`earnings/attribution?orderId=${encodeURIComponent(row.orderId || "")}`)}>
                    {row.orderId || "—"}
                  </Link>
                </td>
                <td>{fmtInr(row.baseAmount)}</td>
                <td>
                  <p className="font-semibold text-stone-900">{fmtInr(row.commissionAmount)}</p>
                  <p className="text-[12px] text-stone-500">{row.ratePct != null ? `${row.ratePct}% as ` : ""}{(ROLE_LABELS[row.role] || row.role || "").toLowerCase()}</p>
                </td>
                <td><Status value={row.status} label={COMMISSION_LABELS[row.status]} /></td>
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
        noun="commissions"
        disabled={list.loading}
        onPage={url.setPage}
      />
    </div>
  );
};

export default EarningsCommissions;
