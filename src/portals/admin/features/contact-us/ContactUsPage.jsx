import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CheckCircle2, RotateCcw } from "lucide-react";
import { apiConnector } from "../../../../shared/api/apiConnector";
import { formatDateTime as formatDt } from "../../../../shared/lib/formatDate";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { IconAction, ListBar, ListError, PageBar, RowActions, TableMessage } from "../../../../shared/ui/ListBar";
import { ListWithPanel, RecordPanel } from "../../../../shared/ui/RecordPanel";
import { rowPanelProps } from "../../../../shared/ui/rowPanel";
import { btnPrimary, tableHeadClass } from "../../../../shared/ui/styles";
import { Badge } from "../../../../shared/ui/ui";

const STATUSES = [
  { id: "", label: "All" },
  { id: "false", label: "Pending" },
  { id: "true", label: "Resolved" },
];

/** Messages sent with the shop's contact form. */
export default function ContactUsPage() {
  const [searchParams] = useSearchParams();
  const [requests, setRequests] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState({
    page: 1,
    limit: 20,
    name: "",
    isResolved: searchParams.get("resolved") || "",
    startDate: "",
    endDate: "",
  });
  const change = (values) => setQuery((prev) => ({ ...prev, page: 1, ...values }));
  const [selectedMessage, setSelectedMessage] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiConnector("GET", "/contact-us/getAll", null, {}, query);
      const data = res?.data || res;
      const list = data.items || [];
      setRequests(list);
      setTotal(data.total ?? data.pagination?.total ?? list.length);
      setError("");
    } catch (err) {
      setError(err?.message || "Failed to load contact requests");
      setRequests([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleResolve = async (id, currentStatus) => {
    try {
      await apiConnector("PATCH", `/contact-us/${id}/resolve`, { resolved: !currentStatus });
      setSelectedMessage((prev) => (prev?._id === id ? { ...prev, isResolved: !currentStatus } : prev));
      await load();
    } catch (err) {
      setError(err?.message || "Failed to update the request");
    }
  };

  return (
    <div className="text-stone-900">
      <ListBar
        title="Contact requests"
        search={{ value: query.name, placeholder: "Search name", live: true, onSearch: (name) => change({ name }) }}
        fields={[
          { key: "isResolved", label: "Status", type: "select", value: query.isResolved, options: STATUSES, wide: true },
          { key: "startDate", label: "From", type: "date", value: query.startDate },
          { key: "endDate", label: "To", type: "date", value: query.endDate },
        ]}
        onApply={change}
      />
      <ListError>{error}</ListError>

      <ListWithPanel
        panel={
          selectedMessage ? (
            <RecordPanel
              title={selectedMessage.name || "Contact request"}
              subtitle={formatDt(selectedMessage.createdAt)}
              onClose={() => setSelectedMessage(null)}
              footer={
                <button
                  type="button"
                  className={btnPrimary}
                  onClick={() => toggleResolve(selectedMessage._id, selectedMessage.isResolved)}
                >
                  {selectedMessage.isResolved ? "Mark pending" : "Mark resolved"}
                </button>
              }
              sections={[
                {
                  title: "Contact",
                  rows: [
                    ["Email", selectedMessage.email],
                    ["Phone", selectedMessage.phone],
                    ["Status", selectedMessage.isResolved ? "Resolved" : "Pending"],
                  ],
                },
                { title: "Subject", text: selectedMessage.subject },
                { title: "Message", text: selectedMessage.message },
              ]}
            />
          ) : null
        }
      >
      <div className={tableScrollShell}>
        <table className="w-full min-w-[860px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              {["Name", "Email", "Subject", "Message", "Status", "Date"].map((name) => <th key={name} className={thClass}>{name}</th>)}
              <th className={`${thClass} w-20 text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className={`divide-y divide-border/60 ${loading ? "opacity-60" : ""}`}>
            {!requests.length ? (
              <TableMessage columns={7} loading={loading}>
                {query.name || query.isResolved || query.startDate || query.endDate ? "No request matches." : "No contact requests yet."}
              </TableMessage>
            ) : (
              requests.map((item) => (
                <tr
                  key={item._id}
                  {...rowPanelProps({
                    open: selectedMessage?._id === item._id,
                    onToggle: () => setSelectedMessage((open) => (open?._id === item._id ? null : item)),
                    label: `Read the message from ${item.name || "customer"}`,
                  })}
                >
                  <td className="font-medium whitespace-nowrap text-stone-900">{item.name || "—"}</td>
                  <td className="max-w-[180px] truncate text-stone-600">{item.email || "—"}</td>
                  <td className="max-w-[160px] truncate text-stone-600">{item.subject || "—"}</td>
                  <td className="max-w-[260px]"><p className="line-clamp-2 text-stone-700">{item.message}</p></td>
                  <td><Badge tone={item.isResolved ? "success" : "warning"}>{item.isResolved ? "Resolved" : "Pending"}</Badge></td>
                  <td className="whitespace-nowrap text-stone-500">{formatDt(item.createdAt)}</td>
                  <td onClick={(event) => event.stopPropagation()}>
                    <RowActions>
                      <IconAction
                        icon={item.isResolved ? RotateCcw : CheckCircle2}
                        label={item.isResolved ? "Mark pending" : "Mark resolved"}
                        onClick={() => toggleResolve(item._id, item.isResolved)}
                      />
                    </RowActions>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      </ListWithPanel>
      <PageBar page={query.page} limit={query.limit} total={total} loading={loading} noun="requests" onPage={(page) => change({ page })} onLimit={(limit) => change({ limit })} />
    </div>
  );
}
