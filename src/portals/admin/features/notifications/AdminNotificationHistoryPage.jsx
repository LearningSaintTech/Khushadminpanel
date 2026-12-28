import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { adminNotificationApi } from "../../../../shared/api/notificationApi.js";
import { formatDateTime as formatDt } from "../../../../shared/lib/formatDate";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { ListBar, ListError, PageBar, TableMessage } from "../../../../shared/ui/ListBar";
import { ListWithPanel, RecordPanel } from "../../../../shared/ui/RecordPanel";
import { rowPanelProps } from "../../../../shared/ui/rowPanel";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { Badge } from "../../../../shared/ui/ui";

const CHANNELS = [
  { id: "", label: "All" },
  { id: "email", label: "Email" },
  { id: "sms", label: "SMS" },
  { id: "whatsapp", label: "WhatsApp" },
];
const RESULTS = [{ id: "", label: "All" }, { id: "true", label: "Sent" }, { id: "false", label: "Failed" }];
const EMPTY = { channel: "", success: "", from: "", to: "" };

export default function AdminNotificationHistoryPage() {
  const isSentView = useLocation().pathname.endsWith("/sent");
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
      const res = await adminNotificationApi.getHistory(used);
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
        title={isSentView ? "All sent notifications" : "Notification history"}
        fields={[
          { key: "channel", label: "Channel", type: "select", value: query.channel, options: CHANNELS },
          { key: "success", label: "Result", type: "select", value: query.success, options: RESULTS },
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
              title={panelRow.templateKey || "Message"}
              subtitle={formatDt(panelRow.createdAt)}
              onClose={() => setPanelId(null)}
              sections={[
                {
                  title: "Message",
                  rows: [
                    ["Channel", panelRow.channel],
                    ["Recipient", panelRow.recipient],
                    ["Template", panelRow.templateKey],
                    ["Result", panelRow.success ? "Success" : "Failed"],
                    ["Date", formatDt(panelRow.createdAt)],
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
                {["Channel", "Sent to", "Template", "Result", "Error", "Date"].map((name) => <th key={name} className={thClass}>{name}</th>)}
              </tr>
            </thead>
            <tbody className={`divide-y divide-border/60 ${loading ? "opacity-60" : ""}`}>
              {!list.length ? (
                <TableMessage columns={6} loading={loading}>{filtered ? "No message matches." : "Nothing sent yet."}</TableMessage>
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
                    <td className="font-medium capitalize text-stone-900">{row.channel}</td>
                    <td className="whitespace-nowrap text-stone-700">{row.recipient ?? "—"}</td>
                    <td className="text-stone-600">{row.templateKey ?? "—"}</td>
                    <td><Badge tone={row.success ? "success" : "danger"}>{row.success ? "Sent" : "Failed"}</Badge></td>
                    <td className="max-w-[260px] truncate text-stone-600" title={row.error}>{row.error ?? "—"}</td>
                    <td className="whitespace-nowrap text-stone-500">{formatDt(row.createdAt)}</td>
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
