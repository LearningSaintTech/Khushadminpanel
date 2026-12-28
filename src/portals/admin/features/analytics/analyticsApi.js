import { apiConnector } from "../../../../shared/api/apiConnector";

/** One page of ready-made numbers. `page`: overview, funnel, traffic, products, customers, marketing, payments, delivery, stock. */
export const getAnalyticsPage = (page, params) => apiConnector("GET", `/analytics/insights/${page}`, null, {}, params);

/** The raw events of one day, 50 at a time. */
export const getAnalyticsEventLog = (params) => apiConnector("GET", "/analytics/insights/event-log", null, {}, params);
