import { apiConnector } from "../../../../shared/api/apiConnector";

const getData = (res) => res?.data ?? res;

/** Read-only access to old data moved to S3 cold storage (admin only). */
export const dataArchiveApi = {
  overview: () => apiConnector("GET", `/admin/data-archive/overview`).then(getData),

  listDays: (params = {}) =>
    apiConnector("GET", `/admin/data-archive/days`, null, {}, params).then(getData),

  listRecords: (params = {}) =>
    apiConnector("GET", `/admin/data-archive/records`, null, {}, params).then(getData),

  /** Search one collection across a date range (max 92 days). */
  search: (params = {}) =>
    apiConnector("GET", `/admin/data-archive/search`, null, {}, params).then(getData),

  /** Resolves to a Blob (.jsonl.gz). */
  downloadFile: (key) =>
    apiConnector("GET", `/admin/data-archive/download`, null, {}, { key }, { responseType: "blob" }),
};
