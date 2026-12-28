import { useCallback, useEffect, useState } from "react";
import { adminNotificationApi } from "../../../../shared/api/notificationApi.js";
import { formatDateTime as formatDt } from "../../../../shared/lib/formatDate";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { ListBar, ListError, PageBar, TableMessage } from "../../../../shared/ui/ListBar";
import { ListWithPanel, RecordPanel } from "../../../../shared/ui/RecordPanel";
import { rowPanelProps } from "../../../../shared/ui/rowPanel";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { Badge } from "../../../../shared/ui/ui";

const TONES = { queued: "neutral", sent: "info", delivered: "success", read: "success", failed: "danger" };
const label = (key) => key[0].toUpperCase() + key.slice(1);
const STATUSES = [{ id: "", label: "All" }, ...Object.keys(TONES).map((id) => ({ id, label: label(id) }))];

function StatusPill({ status }) {
  const key = String(status || "queued").toLowerCase();
  return <Badge tone={TONES[key]}>{label(key)}</Badge>;
}
const EMPTY = { status: "", templateKey: "", orderId: "", phone: "", from: "", to: "" };

export default function AdminWhatsappMessagesPage() {
  const [list, setList] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState({ page: 1, limit: 20, ...EMPTY });
  const change = (values) => setQuery((prev) => ({ ...prev, page: 1, ...values }));
  const filtered = Object.keys(EMPTY).some((key) => query[key]);
  /** Message shown beside the list. */
  const [panelId, setPanelId] = useState(null);
  const panelRow = list.find((row) => row._id === panelId);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const used = Object.fromEntries(Object.entries(query).filter(([, value]) => value));
      const res = await adminNotificationApi.listWhatsappMessages(used);
      const data = res?.list ? res : res?.data || {};
      setList(Array.isArray(data.list) ? data.list : []);
      setTotal(Number(data.total) || 0);
      setError("");
    } catch (err) {
      setError(err?.message || "Failed to load messages");
      setList([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="text-stone-900">
      <ListBar
        title="WhatsApp messages"
        search={{ value: query.orderId, placeholder: "Search order ID", onSearch: (orderId) => change({ orderId }) }}
        fields={[
          { key: "status", label: "Status", type: "select", value: query.status, options: STATUSES },
          { key: "phone", label: "Phone", type: "text", value: query.phone, placeholder: "91…" },
          { key: "templateKey", label: "Template", type: "text", value: query.templateKey, placeholder: "ORDER_CONFIRMED", wide: true },
          { key: "from", label: "From", type: "date", value: query.from },
          { key: "to", label: "To", type: "date", value: query.to },
        ]}
        onApply={change}
      />
      <ListError>{error}</ListError>
      <ListWithPanel
        panel={
          panelRow ? (
            <RecordPanel
              title={panelRow.templateKey || "WhatsApp message"}
              subtitle={panelRow.phone}
              onClose={() => setPanelId(null)}
              sections={[
                {
                  title: "Message",
                  rows: [
                    ["Status", <StatusPill key="status" status={panelRow.status} />],
                    ["Phone", panelRow.phone],
                    ["Order", panelRow.orderId],
                    ["Meta template", panelRow.metaTemplateName],
                    ["Message ID", panelRow.wamid],
                  ],
                },
                {
                  title: "Progress",
                  rows: [
                    ["Sent", formatDt(panelRow.sentAt || panelRow.createdAt)],
                    ["Delivered", panelRow.deliveredAt ? formatDt(panelRow.deliveredAt) : ""],
                    ["Read", panelRow.readAt ? formatDt(panelRow.readAt) : ""],
                  ],
                },
                { title: "Error", text: panelRow.error },
              ]}
            />
          ) : null
        }
      >
        <div className={tableScrollShell}>
          <table className="w-full min-w-[860px] text-left text-[12px]">
            <thead className={tableHeadClass}>
              <tr>
                {["Sent", "Phone", "Template", "Order", "Status", "Delivered", "Read", "Error"].map((name) => <th key={name} className={thClass}>{name}</th>)}
              </tr>
            </thead>
            <tbody className={`divide-y divide-border/60 ${loading ? "opacity-60" : ""}`}>
              {!list.length ? (
                <TableMessage columns={8} loading={loading}>{filtered ? "No message matches." : "No WhatsApp messages yet."}</TableMessage>
              ) : (
                list.map((row) => (
                  <tr
                    key={row._id}
                    {...rowPanelProps({
                      open: panelId === row._id,
                      onToggle: () => setPanelId((id) => (id === row._id ? null : row._id)),
                      label: `Show message to ${row.recipient || row.phone || "customer"}`,
                    })}
                  >
                    <td className="whitespace-nowrap text-stone-500">{formatDt(row.sentAt || row.createdAt)}</td>
                    <td className="whitespace-nowrap">{row.phone || "—"}</td>
                    <td>
                      <p className="font-medium text-stone-900">{row.templateKey || "—"}</p>
                      {row.metaTemplateName ? <p className="text-[12px] text-stone-500">{row.metaTemplateName}</p> : null}
                    </td>
                    <td className="whitespace-nowrap text-stone-700">{row.orderId || "—"}</td>
                    <td><StatusPill status={row.status} /></td>
                    <td className="whitespace-nowrap text-stone-500">{formatDt(row.deliveredAt)}</td>
                    <td className="whitespace-nowrap text-stone-500">{formatDt(row.readAt)}</td>
                    <td className="max-w-[180px] truncate text-danger" title={row.error}>{row.error || "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </ListWithPanel>
      <PageBar page={query.page} limit={query.limit} total={total} loading={loading} noun="messages" onPage={(page) => change({ page })} onLimit={(limit) => change({ limit })} />
    </div>
  );
}
