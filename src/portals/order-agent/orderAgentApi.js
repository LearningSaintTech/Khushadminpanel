import { apiConnector } from "../../shared/api/apiConnector";

const AUTH = "/order-agent/auth";

export const orderAgentLogin = (data) => apiConnector("POST", `${AUTH}/login`, data);

export const orderAgentVerifyOtp = (data) =>
  apiConnector("POST", `${AUTH}/verify-otp`, data);

export const orderAgentResendOtp = (data) =>
  apiConnector("POST", `${AUTH}/resend-otp`, data);

export const orderAgentLogout = () => apiConnector("POST", `${AUTH}/logout`);

/** Single call for all Order Agent sidebar status / provider / stale counts. */
export const getOrderAgentSidebarCounts = ({ view = "item" } = {}) => {
  const params = new URLSearchParams();
  if (view === "order") params.set("view", "order");
  const query = params.toString();
  return apiConnector("GET", `/order-agent/meta/sidebar-counts${query ? `?${query}` : ""}`);
};

