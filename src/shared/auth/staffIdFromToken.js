import { jwtDecode } from "jwt-decode";

export function staffIdFromToken(token) {
  try {
    const d = jwtDecode(token);
    return String(d.userId || d.id || d.sub || "");
  } catch {
    return "";
  }
}
