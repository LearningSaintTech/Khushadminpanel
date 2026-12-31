import { apiConnector } from "../../../../shared/api/apiConnector";

const BASE = "/admin/wallet";

export const getWalletOverview = () => apiConnector("GET", `${BASE}/overview`);

export const getCashWallets = (page = 1, limit = 20, search = "") => {
  let url = `${BASE}/cash-wallets?page=${page}&limit=${limit}`;
  if (search?.trim()) url += `&search=${encodeURIComponent(search.trim())}`;
  return apiConnector("GET", url);
};

export const getCashTransactions = (
  page = 1,
  limit = 20,
  { source = "", type = "", status = "", search = "", userId = "" } = {},
) => {
  let url = `${BASE}/cash-transactions?page=${page}&limit=${limit}`;
  if (source) url += `&source=${encodeURIComponent(source)}`;
  if (type) url += `&type=${encodeURIComponent(type)}`;
  if (status) url += `&status=${encodeURIComponent(status)}`;
  if (userId) url += `&userId=${encodeURIComponent(userId)}`;
  else if (search?.trim()) url += `&search=${encodeURIComponent(search.trim())}`;
  return apiConnector("GET", url);
};

export const getRewardWallets = (page = 1, limit = 20, search = "") => {
  let url = `${BASE}/reward-wallets?page=${page}&limit=${limit}`;
  if (search?.trim()) url += `&search=${encodeURIComponent(search.trim())}`;
  return apiConnector("GET", url);
};

export const getRewardTransactions = (
  page = 1,
  limit = 20,
  { type = "", source = "", search = "", userId = "" } = {},
) => {
  let url = `${BASE}/reward-transactions?page=${page}&limit=${limit}`;
  if (type) url += `&type=${encodeURIComponent(type)}`;
  if (source) url += `&source=${encodeURIComponent(source)}`;
  if (userId) url += `&userId=${encodeURIComponent(userId)}`;
  else if (search?.trim()) url += `&search=${encodeURIComponent(search.trim())}`;
  return apiConnector("GET", url);
};

/** Asks for a wallet change. The wallet moves only after a second person approves it. */
export const adjustWallet = (body) =>
  apiConnector("POST", `${BASE}/adjust`, body);

export const getWalletChanges = (page = 1, limit = 20, { status = "", userId = "" } = {}) => {
  let url = `${BASE}/changes?page=${page}&limit=${limit}`;
  if (status) url += `&status=${encodeURIComponent(status)}`;
  if (userId) url += `&userId=${encodeURIComponent(userId)}`;
  return apiConnector("GET", url);
};
/** Waiting requests that pass every check, and why the others do not. */
export const getReadyWalletChanges = () => apiConnector("GET", `${BASE}/changes/ready`);
export const approveWalletChange = (id, body = {}) => apiConnector("POST", `${BASE}/changes/${id}/approve`, body);
export const rejectWalletChange = (id, reason) => apiConnector("POST", `${BASE}/changes/${id}/reject`, { reason });
