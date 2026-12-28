import { useCallback } from "react";
import { useAdminPanelBasePath } from "../../context/AdminPanelBasePathContext";

/** Turns "brands/create" into the full address for the panel in use (admin or sub-admin). */
export function useAdminPath() {
  const basePath = useAdminPanelBasePath();
  return useCallback(
    (suffix) => `${basePath}/${String(suffix || "").replace(/^\/+/, "")}`.replace(/\/+/g, "/"),
    [basePath],
  );
}
