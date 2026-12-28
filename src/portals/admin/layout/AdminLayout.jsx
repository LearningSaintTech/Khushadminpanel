import { useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Outlet, useNavigate } from "react-router-dom";
import { AdminPanelBasePathProvider, useAdminPanelBasePath } from "../../../shared/context/AdminPanelBasePathContext";
import { ModuleAccessProvider, useModuleAccess } from "../../../shared/context/ModuleAccessContext";
import SubadminModuleGate from "../../../shared/auth/SubadminModuleGate";
import { canAccessPanelPath } from "../../../shared/auth/adminPanelModuleMap";
import logger from "../../../shared/lib/logger.js";
import PanelFrame from "../../../shared/panel/PanelFrame";
import { logout } from "../../../shared/store/globalSlice";
import { subadminApi } from "../../subadmin/subadminApi";
import { logoutUser } from "../features/auth/authApi";
import { visibleMenu } from "./adminMenu";

const layoutLog = logger.child("layout");

function useAccount(basePath) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.global?.user);
  const { rawRole, isFullAdmin } = useModuleAccess();
  const isSubadminPanel = basePath === "/subadmin";
  const role = rawRole === "super_subadmin" ? "Super sub-admin" : isFullAdmin ? "Admin" : "Sub-admin";

  return {
    name: user?.name || role,
    role,
    profileTo: `${basePath}/profile`,
    async onSignOut() {
      try {
        if (isSubadminPanel) await subadminApi.logout();
        else await logoutUser();
      } catch (error) {
        // The local session ends either way.
        layoutLog.warn("logout failed", { message: error?.message || String(error), status: error?.response?.status });
      }
      dispatch(logout());
      navigate(isSubadminPanel ? "/subadmin/login" : "/admin");
    },
  };
}

function LayoutInner() {
  const basePath = useAdminPanelBasePath();
  const { canUse, isFullAdmin } = useModuleAccess();
  const account = useAccount(basePath);
  const menu = useMemo(
    () => visibleMenu((tab) => canAccessPanelPath({ pathname: `${basePath}/${tab.to}`, basePath, isFullAdmin, canUse })),
    [basePath, canUse, isFullAdmin],
  );

  return (
    <PanelFrame basePath={basePath} title="Admin console" menu={menu} account={account} showBell={canUse(["notification"])}>
      <SubadminModuleGate>
        <Outlet />
      </SubadminModuleGate>
    </PanelFrame>
  );
}

/** @param {{ basePath?: string, filterSidebar?: boolean }} props */
export default function Layout({ basePath = "/admin", filterSidebar = false }) {
  return (
    <AdminPanelBasePathProvider basePath={basePath}>
      <ModuleAccessProvider basePath={basePath} filterByModules={filterSidebar}>
        <LayoutInner />
      </ModuleAccessProvider>
    </AdminPanelBasePathProvider>
  );
}
