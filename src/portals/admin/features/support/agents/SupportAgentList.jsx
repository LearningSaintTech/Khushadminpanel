import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { getSupportPresence } from "../tickets/supportTicketsApi";
import { useSupportSocket } from "../../../../../shared/support/desk/useSupportSocket";
import { deleteSupportAgent, getSupportAgents, updateSupportAgent } from "./supportAgentsApi";
import { unwrapData } from "../../../../../shared/support/supportShared";
import { formatDateTime as formatDt } from "../../../../../shared/lib/formatDate";
import { tableScrollShell, thClass } from "../../../../../shared/lib/classNames";
import { CreateButton, DeleteAction, EditAction, ListBar, ListError, OnOff, PageBar, RowActions, TableMessage } from "../../../../../shared/ui/ListBar";
import { Badge, Select } from "../../../../../shared/ui/ui";
import { tableHeadClass } from "../../../../../shared/ui/styles";
import { useAdminPath } from "../../../../../shared/ui/useAdminPath";

const STATUSES = [{ id: "", label: "All" }, { id: "OPEN", label: "Open" }, { id: "CLOSED", label: "Closed" }];
const MODES = [{ id: "", label: "All" }, { id: "true", label: "Automatic" }, { id: "false", label: "By hand" }];

export default function SupportAgentList() {
  const navigate = useNavigate();
  const ap = useAdminPath();

  const [agents, setAgents] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState({ page: 1, limit: 20, search: "", status: "", auto: "" });
  const change = (values) => setQuery((prev) => ({ ...prev, page: 1, ...values }));
  const [savingId, setSavingId] = useState("");
  // agentId → { online, away } from the live presence list + socket updates.
  const [presence, setPresence] = useState({});

  useEffect(() => {
    getSupportPresence()
      .then((res) => {
        const rows = unwrapData(res)?.agents || [];
        setPresence(Object.fromEntries(rows.map((p) => [String(p.agentId), { online: true, away: Boolean(p.away) }])));
      })
      .catch(() => {});
  }, []);

  useSupportSocket({
    handlers: {
      "agent:presence": (p) => {
        if (!p?.agentId) return;
        setPresence((cur) => ({ ...cur, [String(p.agentId)]: { online: Boolean(p.online), away: Boolean(p.away) } }));
      },
    },
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = unwrapData(await getSupportAgents(query.page, query.limit, query.search, query.status, query.auto));
      const list = data?.agents || data?.items || [];
      setAgents(list);
      setTotal(data?.pagination?.total ?? list.length);
      setError("");
    } catch (err) {
      setError(err?.message || "Failed to load support agents");
      setAgents([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (agent) => {
    if (!window.confirm(`Delete agent "${agent.name}"?`)) return;
    try {
      await deleteSupportAgent(agent._id);
      toast.success("Agent deleted");
      load();
    } catch (err) {
      setError(err?.message || "Delete failed");
    }
  };

  const setAuto = async (agent, autoAssignmentEnabled) => {
    setSavingId(agent._id);
    try {
      await updateSupportAgent(agent._id, { autoAssignmentEnabled });
      toast.success(autoAssignmentEnabled ? `${agent.name} now gets chats automatically` : `${agent.name} now gets chats only by hand`);
      await load();
    } catch (err) {
      setError(err?.message || "Failed to change how chats are given");
    } finally {
      setSavingId("");
    }
  };

  const now = (agent) => {
    const p = presence[String(agent._id)];
    if (!p?.online) return <Badge>Offline</Badge>;
    return p.away ? <Badge tone="warning">Away</Badge> : <Badge tone="success">Online</Badge>;
  };

  return (
    <div className="text-stone-900">
      <ListBar
        title="Support agents"
        search={{ value: query.search, placeholder: "Search name or phone", live: true, onSearch: (search) => change({ search }) }}
        fields={[
          { key: "status", label: "Status", type: "select", value: query.status, options: STATUSES },
          { key: "auto", label: "Gets new chats", type: "select", value: query.auto, options: MODES },
        ]}
        onApply={change}
      >
        <CreateButton onClick={() => navigate(ap("support-agents/create"))}>Add agent</CreateButton>
      </ListBar>
      <ListError>{error}</ListError>
      <div className={tableScrollShell}>
        <table className="w-full min-w-[900px] text-left text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              {["Name", "Phone", "Badge", "Status", "Now", "Gets new chats", "Open chats", "Created"].map((name) => <th key={name} className={thClass}>{name}</th>)}
              <th className={`${thClass} w-24 text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className={`divide-y divide-border/60 ${loading ? "opacity-60" : ""}`}>
            {!agents.length ? (
              <TableMessage columns={9} loading={loading}>{query.search || query.status || query.auto ? "No agent matches." : "No support agents yet."}</TableMessage>
            ) : (
              agents.map((agent) => (
                <tr key={agent._id}>
                  <td className="font-medium text-stone-900">{agent.name}</td>
                  <td className="whitespace-nowrap text-stone-700">{agent.phoneNumber}</td>
                  <td className="text-stone-700">{agent.ticketNumber || "—"}</td>
                  <td><OnOff on={agent.status === "OPEN"} yes="Open" no="Closed" /></td>
                  <td>{now(agent)}</td>
                  <td>
                    <Select
                      className="w-32"
                      value={String(Boolean(agent.autoAssignmentEnabled))}
                      disabled={savingId === agent._id}
                      onChange={(event) => setAuto(agent, event.target.value === "true")}
                      aria-label={`How ${agent.name} gets new chats`}
                    >
                      <option value="true">Automatic</option>
                      <option value="false">By hand</option>
                    </Select>
                  </td>
                  <td className="whitespace-nowrap tabular-nums">
                    {agent.assignedTicketsCount ?? 0}
                    <span className="text-stone-500"> of {agent.maxOpenTickets || "usual limit"}</span>
                  </td>
                  <td className="whitespace-nowrap text-stone-500">{formatDt(agent.createdAt)}</td>
                  <td>
                    <RowActions>
                      <EditAction label="Edit agent" onClick={() => navigate(ap(`support-agents/edit/${agent._id}`))} />
                      <DeleteAction label="Delete agent" onClick={() => remove(agent)} />
                    </RowActions>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <PageBar page={query.page} limit={query.limit} total={total} loading={loading} noun="agents" onPage={(page) => change({ page })} onLimit={(limit) => change({ limit })} />
    </div>
  );
}
