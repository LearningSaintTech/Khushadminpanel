import axios from "axios";
import appStore from "../../redux/Appstore";
import { setToken, setRole } from "../../redux/GlobalSlice";
import { decodeTokenRole, getLoginPathForPathname, normalizeRole } from "../../utils/authRole";
import { getApiBaseUrl, getOrCreateDeviceId } from "../../utils/apiConfig";
import {
  refreshAccessTokenWithFallback,
  resolveRefreshRole,
} from "../../utils/authSession";
import { performLogout } from "../../utils/sessionLogout";
import {
  isRateLimitedStatus,
  normalizeRateLimitMessage,
  RATE_LIMIT_MESSAGE,
} from "../../utils/apiErrors";
import logger from "../../utils/logger.js";
import { redactForLog } from "../../utils/logRedact.util.js";
import toast from "react-hot-toast";
import { reportClientTimeout, isAxiosTimeoutError } from "../../utils/reportClientTimeout";
import { areViewOnlyWritesBlocked, isSafeHttpMethod } from "../../utils/staffWriteGate";

const apiLog = logger.child("api");

const apiBaseUrl = getApiBaseUrl();

const axiosInstance = axios.create({
  baseURL: apiBaseUrl,
  timeout: 60000,
  withCredentials: true,
});

let refreshPromise = null;

function isAuthRequestUrl(url = "") {
  return (
    /\/login$/i.test(url) ||
    /\/verify-otp$/i.test(url) ||
    /\/resend-otp$/i.test(url) ||
    /\/otp$/i.test(url) ||
    /newAccessToken/i.test(url)
  );
}

/** Panel switch APIs — 401 should not force a full logout (show error on select screen). */
function isDesignerPanelSwitchUrl(url = "") {
  return (
    /\/designer\/auth\/select-panel/i.test(url) ||
    /\/designer\/auth\/panels/i.test(url)
  );
}

function isAuthPagePath() {
  if (typeof window === "undefined") return false;
  const path = window.location.pathname || "";
  return (
    /\/login$|\/verify-otp$|\/otp$|^\/admin\/?$/.test(path) ||
    path.endsWith("/admin") ||
    path.includes("/designer/select-panel")
  );
}

function getStoredToken() {
  return appStore.getState()?.global?.token ?? null;
}

async function runTokenRefresh() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const state = appStore.getState().global;
    const pathname = typeof window !== "undefined" ? window.location.pathname : "";
    const role = resolveRefreshRole({
      token: state?.token,
      role: state?.role,
      pathname,
    });
    if (!role || normalizeRole(role) === "ORDER_AGENT") return null;

    const token = await refreshAccessTokenWithFallback(role, pathname);
    if (token) {
      appStore.dispatch(setRole(decodeTokenRole(token)));
    }
    return token;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

axiosInstance.interceptors.request.use(
  (config) => {
    config.metadata = { ...(config.metadata || {}), startedAt: Date.now() };

    const token = getStoredToken();
    // Don't overwrite an explicit Authorization header (e.g. designer switch with ops token).
    const hasAuthHeader =
      config.headers?.Authorization ||
      config.headers?.authorization;
    if (token && !hasAuthHeader) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const deviceId = getOrCreateDeviceId();
    if (deviceId) {
      config.headers["x-device-id"] = deviceId;
    }

    const method = config.method || "get";
    const url = String(config.url || "");
    if (
      areViewOnlyWritesBlocked() &&
      !isSafeHttpMethod(method) &&
      !isAuthRequestUrl(url) &&
      !/\/logout$/i.test(url)
    ) {
      toast.error("View-only access — you cannot change data in this module.", {
        id: "subadmin-view-only",
      });
      const err = new Error(
        "View-only access: you can browse this module but cannot create, edit, or delete."
      );
      err.status = 403;
      err.config = config;
      return Promise.reject(err);
    }

    if (import.meta.env.DEV && String(config.url || "").includes("pricing-history")) {
      apiLog.debug("pricing-history request", {
        method: config.method?.toUpperCase(),
        url: config.url,
        baseURL: config.baseURL,
        full: `${config.baseURL || ""}${config.url || ""}`,
        hasToken: Boolean(token),
      });
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    reportClientTimeout(error, { client: "admin" });

    const payload = error?.response?.data;
    const status = error?.response?.status;
    const originalConfig = error?.config;

    const base =
      typeof payload === "object" && payload !== null && !Array.isArray(payload)
        ? { ...payload }
        : {};
    if (typeof status === "number") {
      base.status = status;
    }
    if (typeof payload === "string" && payload.trim()) {
      const cannotRoute = payload.match(/Cannot (GET|POST|PUT|PATCH|DELETE) ([^\s<]+)/i);
      base.message = cannotRoute
        ? `API route not found: ${cannotRoute[2]}. Deploy the latest backend or point VITE_API_BASE_URL to your local server.`
        : payload.includes("<!DOCTYPE") || payload.includes("<html")
          ? error?.message || "Request failed"
          : payload;
    }
    if (!base.message) {
      base.message =
        (typeof payload === "object" && payload?.message) ||
        error?.message ||
        "Something went wrong";
    }

    // Preserve enough context for timeout reporting if callers only see `base`
    if (isAxiosTimeoutError(error)) {
      base.code = error.code || "ECONNABORTED";
      base.timeoutMs = originalConfig?.timeout ?? null;
      base.__axiosConfig = originalConfig;
      base.isTimeout = true;
    }

    if (isRateLimitedStatus(status)) {
      base.message = RATE_LIMIT_MESSAGE;
      if (typeof window !== "undefined" && isAuthRequestUrl(originalConfig?.url)) {
        toast.error(RATE_LIMIT_MESSAGE, { id: "api-rate-limited" });
      }
    } else {
      base.message = normalizeRateLimitMessage(base.message, status);
    }

    if (import.meta.env.DEV && String(originalConfig?.url || "").includes("pricing-history")) {
      apiLog.error("pricing-history response error", {
        status,
        url: originalConfig?.url,
        baseURL: originalConfig?.baseURL,
        message: base.message,
        payloadPreview: redactForLog(
          typeof payload === "string"
            ? payload.slice(0, 200)
            : payload
        ),
      });
    }

    const canRetry =
      status === 401 &&
      originalConfig &&
      !originalConfig._authRetry &&
      !isAuthRequestUrl(originalConfig.url) &&
      typeof window !== "undefined";

    if (canRetry) {
      try {
        const newToken = await runTokenRefresh();
        if (newToken) {
          appStore.dispatch(setToken(newToken));
          originalConfig._authRetry = true;
          originalConfig.headers = originalConfig.headers || {};
          originalConfig.headers.Authorization = `Bearer ${newToken}`;
          return axiosInstance(originalConfig);
        }
      } catch {
        /* fall through to logout */
      }
    }

    if (
      status === 401 &&
      typeof window !== "undefined" &&
      !isAuthPagePath() &&
      !isDesignerPanelSwitchUrl(originalConfig?.url)
    ) {
      await performLogout({ server: true });
      const loginPath = getLoginPathForPathname(window.location.pathname);
      if (window.location.pathname !== loginPath) {
        window.location.replace(loginPath);
      }
    }

    if (
      status === 403 &&
      typeof window !== "undefined" &&
      (window.location.pathname.startsWith("/subadmin") ||
        String(originalConfig?.url || "").includes("/subadmin/"))
    ) {
      const role = normalizeRole(appStore.getState()?.global?.role);
      const msg = String(base.message || "");
      // The bell loads on every page by itself; staff without it did nothing wrong.
      const fromBell = /\/notification\/(list|unread-count)/.test(String(originalConfig?.url || ""));
      // Refund maker-checker refusals carry their own message; the page shows it.
      if (role === "SUBADMIN" && !fromBell && !/approv|raised this refund|refund/i.test(msg)) {
        toast.error(
          /view-only/i.test(msg)
            ? "View-only access: you cannot change data in this module"
            : "Module access denied",
          { id: "subadmin-module-denied" }
        );
      }
    }

    return Promise.reject(base);
  }
);

function isFormDataPayload(bodyData) {
  if (!bodyData || typeof bodyData !== "object") return false;
  if (typeof FormData !== "undefined" && bodyData instanceof FormData) return true;
  return Object.prototype.toString.call(bodyData) === "[object FormData]";
}

export const apiConnector = (
  method,
  url,
  bodyData = null,
  headers = {},
  params = {},
  requestConfig = {}
) => {
  const finalHeaders = { ...headers };

  if (
    bodyData &&
    !isFormDataPayload(bodyData) &&
    !finalHeaders["Content-Type"] &&
    !finalHeaders["content-type"]
  ) {
    finalHeaders["Content-Type"] = "application/json";
  }

  return axiosInstance({
    method,
    url,
    data: bodyData,
    headers: finalHeaders,
    params,
    ...requestConfig,
  });
};

export { apiBaseUrl };
