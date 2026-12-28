export function getBackendErrorMessage(err, fallback = "Something went wrong") {
  if (err == null) return fallback;
  if (typeof err === "string" && err.trim()) return err.trim();
  const data = err?.response?.data;
  if (typeof data?.message === "string") return data.message;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    const first = data.errors[0];
    return typeof first === "string" ? first : first?.msg || first?.message || fallback;
  }
  if (typeof data?.error === "string") return data.error;
  if (typeof err?.message === "string" && err.message) return err.message;
  return fallback;
}

export const apiErrorText = (error, fallback) => error?.response?.data?.message || error?.message || fallback;

export const anyErrorText = (err, fallback) => (typeof err === "string" ? err : err?.response?.data?.message || err?.message) || fallback;

export const getApiErrorMessage = (err, fallback) =>
  err?.message ||
  (Array.isArray(err?.errors) ? err.errors.map((e) => e.msg || e.message).filter(Boolean).join(", ") : "") ||
  fallback;
