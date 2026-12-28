import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Package } from "lucide-react";
import { getDeliveryAgents, toggleDeliveryAgentStatus } from "./driversApi";
import {
  CreateButton,
  EditAction,
  IconAction,
  ListBar,
  ListError,
  OnOff,
  PageBar,
  PowerAction,
  RowActions,
  TableMessage,
} from "../../../../shared/ui/ListBar";
import { useAdminPath } from "../../../../shared/ui/useAdminPath";
import { tableHeadClass } from "../../../../shared/ui/styles";
import { tableScrollShell, thClass } from "../../../../shared/lib/classNames";
import { unwrapData } from "./driversShared";
import { ACTIVE_OPTIONS as STATUSES } from "../../../../shared/ui/listOptions";

export default function DeliveryAgents() {
  const navigate = useNavigate();
  const ap = useAdminPath();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [query, setQuery] = useState({ page: 1, limit: 20, search: "", status: "" });
  const change = (values) => setQuery((prev) => ({ ...prev, page: 1, ...values }));

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getDeliveryAgents(query.page, query.limit, query.search, query.status ? query.status === "true" : undefined);
      const data = unwrapData(res);
      setRows(data?.deliveryAgents || []);
      setTotal(data?.pagination?.total ?? data?.deliveryAgents?.length ?? 0);
      setError("");
    } catch (err) {
      setError(err?.message || "Failed to load delivery agents");
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async (agent) => {
    setSavingId(agent._id);
    try {
      await toggleDeliveryAgentStatus(agent._id);
      await load();
    } catch (err) {
      setError(err?.message || "Failed to update status");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="text-stone-900">
      <ListBar
        title="Delivery agents"
        search={{ value: query.search, placeholder: "Search name, phone or vehicle", onSearch: (search) => change({ search }), live: true }}
        fields={[{ key: "status", label: "Status", type: "select", value: query.status, options: STATUSES, wide: true }]}
        onApply={change}
      >
        <CreateButton onClick={() => navigate(ap("driver/create"))} />
      </ListBar>
      <ListError>{error}</ListError>
      <div className={tableScrollShell}>
        <table className="w-full min-w-[720px] text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              <th className={thClass}>Name</th>
              <th className={thClass}>Phone</th>
              <th className={thClass}>Vehicle</th>
              <th className={thClass}>City</th>
              <th className={`${thClass} w-28`}>Status</th>
              <th className={`${thClass} w-32 text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading || !rows.length ? (
              <TableMessage columns={6} loading={loading}>{query.search || query.status ? "No delivery agent matches." : "No delivery agents yet."}</TableMessage>
            ) : (
              rows.map((agent) => (
                <tr key={agent._id}>
                  <td>
                    <p className="font-medium text-stone-900">{agent.name || "—"}</p>
                    {agent.email ? <p className="text-[12px] text-stone-500">{agent.email}</p> : null}
                  </td>
                  <td className="whitespace-nowrap text-stone-700">{[agent.countryCode, agent.phoneNumber].filter(Boolean).join(" ") || "—"}</td>
                  <td className="text-stone-700">{agent.bikeNumber || "—"}</td>
                  <td className="text-stone-700">{agent.city || "—"}</td>
                  <td><OnOff on={agent.isActive} /></td>
                  <td>
                    <RowActions>
                      <IconAction icon={Package} label="Delivered orders" onClick={() => navigate(ap(`driver/${agent._id}/deliveries`))} />
                      <PowerAction on={agent.isActive} disabled={savingId === agent._id} onClick={() => toggle(agent)} />
                      <EditAction label="Edit delivery agent" onClick={() => navigate(ap(`driver/edit/${agent._id}`))} />
                    </RowActions>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <PageBar page={query.page} limit={query.limit} total={total} loading={loading} noun="delivery agents" onPage={(page) => change({ page })} onLimit={(limit) => change({ limit })} />
    </div>
  );
}
