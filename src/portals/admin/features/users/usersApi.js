import { apiConnector } from "../../../../shared/api/apiConnector";

const BASE = "/admin/users";

export const listUsers = (params = {}) =>
  apiConnector("GET", BASE, null, {}, params);

export const createUser = (body) => apiConnector("POST", BASE, body);

export const updateUser = (id, body) => apiConnector("PATCH", `${BASE}/${id}`, body);

export const deleteUser = (id) => apiConnector("DELETE", `${BASE}/${id}`);
