import { useMemo } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { RotateCw } from "lucide-react";
import PanelFrame from "../../../shared/panel/PanelFrame";
import { logout } from "../../../shared/store/globalSlice";
import { clearOrderAgentSessionStorage } from "../../../shared/auth/authRole";
import { BarButton } from "../../../shared/ui/ListBar";
import { orderAgentLogout } from "../orderAgentApi";
import { StatusOptionsProvider, useOrderAgentStatusOptions } from "../context/StatusOptionsContext";
import { ViewModeProvider } from "../context/ViewModeContext";
import { orderAgentMenu } from "./orderAgentMenu";

function OrderAgentLayoutShell() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const statusOptions = useOrderAgentStatusOptions();
  const { countsError, refreshSidebarCounts } = statusOptions;
  const menu = useMemo(() => orderAgentMenu(statusOptions), [statusOptions]);

  const signOut = async () => {
    try {
      await orderAgentLogout();
    } catch {
      /* local logout */
    }
    clearOrderAgentSessionStorage();
    dispatch(logout());
    navigate("/order-agent/login", { replace: true });
  };

  return (
    <PanelFrame
      basePath="/order-agent"
      title="Order panel"
      menu={menu}
      account={{ name: "Order agent", role: "Order agent", onSignOut: signOut }}
      controls={countsError ? <BarButton icon={RotateCw} title={countsError} onClick={() => refreshSidebarCounts()}>Counts did not load, try again</BarButton> : null}
    >
      <Outlet />
    </PanelFrame>
  );
}

export default function OrderAgentLayout() {
  return (
    <ViewModeProvider>
      <StatusOptionsProvider>
        <OrderAgentLayoutShell />
      </StatusOptionsProvider>
    </ViewModeProvider>
  );
}
