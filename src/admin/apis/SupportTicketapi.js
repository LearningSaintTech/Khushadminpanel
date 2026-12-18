import { apiConnector } from "../services/Apiconnector";

const BASE = "/admin/support-tickets";

export const getSupportTickets = (params = {}) => {
  const q = new URLSearchParams();
  if (params.page) q.set("page", String(params.page));
  if (params.limit) q.set("limit", String(params.limit));
  if (params.status) q.set("status", params.status);
  if (params.priority) q.set("priority", params.priority);
  if (params.agentId) q.set("agentId", params.agentId);
  if (params.search) q.set("search", params.search);
  if (params.channel) q.set("channel", params.channel);
  if (params.unassigned) q.set("unassigned", "true");
  if (params.breached) q.set("breached", "true");
  if (params.customerId) q.set("customerId", params.customerId);
  const qs = q.toString();
  return apiConnector("GET", qs ? `${BASE}?${qs}` : BASE);
};

export const getSupportTicketQueue = (page = 1, limit = 20) => {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  return apiConnector("GET", `${BASE}/queue?${q.toString()}`);
};

export const getSupportTicketById = (id) => apiConnector("GET", `${BASE}/${id}`);

export const getSupportTicketMessages = (id, page = 1, limit = 50) => {
  const q = new URLSearchParams({ page: String(page), limit: String(limit) });
  return apiConnector("GET", `${BASE}/${id}/messages?${q.toString()}`);
};

export const getSupportTicketHistory = (id, limit = 200) => {
  const q = new URLSearchParams({ limit: String(limit) });
  return apiConnector("GET", `${BASE}/${id}/history?${q.toString()}`);
};

export const sendSupportTicketMessage = (id, message) =>
  apiConnector("POST", `${BASE}/${id}/messages`, typeof message === "string" ? { message } : message);

/** Newest page of messages; pass `before` (a message id) to load older ones. Staff see notes. */
export const getSupportTicketMessagesPage = (id, { before, limit = 40 } = {}) => {
  const q = new URLSearchParams({ limit: String(limit) });
  if (before) q.set("before", String(before));
  return apiConnector("GET", `${BASE}/${id}/messages?${q.toString()}`);
};

export const getSupportCustomerHistory = (id) => apiConnector("GET", `${BASE}/${id}/customer-history`);

export const getSupportQuickReplies = () => apiConnector("GET", `${BASE}/quick-replies`);

export const getSupportSettings = () => apiConnector("GET", `${BASE}/settings`);

export const saveSupportSettings = (body) => apiConnector("PUT", `${BASE}/settings`, body);

export const getSupportMetrics = ({ from, to } = {}) => {
  const q = new URLSearchParams();
  if (from) q.set("from", from);
  if (to) q.set("to", to);
  const qs = q.toString();
  return apiConnector("GET", qs ? `${BASE}/metrics?${qs}` : `${BASE}/metrics`);
};

export const getSupportPresence = () => apiConnector("GET", `${BASE}/presence`);

export const routeSupportQueue = () => apiConnector("POST", `${BASE}/route-queue`);

export const assignSupportTicket = (id, agentId) =>
  apiConnector("PATCH", `${BASE}/${id}/assign`, { agentId });

export const assignNextSupportTicket = (agentId) =>
  apiConnector("PATCH", `${BASE}/assign-next`, { agentId });

export const updateSupportTicketStatus = (id, status) =>
  apiConnector("PATCH", `${BASE}/${id}/status`, { status });

export const resolveSupportTicket = (id) =>
  apiConnector("PATCH", `${BASE}/${id}/resolve`);

export const deleteSupportTicket = (id) => apiConnector("DELETE", `${BASE}/${id}`);
