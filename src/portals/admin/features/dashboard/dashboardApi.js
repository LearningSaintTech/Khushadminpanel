import { apiConnector } from "../../../../shared/api/apiConnector";

/** Everything the dashboard shows, in one request. The server leaves out what this person may not see. */
export const getDashboardToday = () => apiConnector("GET", "/admin/dashboard/today");
