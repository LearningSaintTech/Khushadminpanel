import { Outlet, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Users } from "lucide-react";
import { canSwitchDesignerPanels } from "../../../shared/auth/authRole";
import PanelFrame from "../../../shared/panel/PanelFrame";
import { logout } from "../../../shared/store/globalSlice";
import { BarButton } from "../../../shared/ui/ListBar";
import { readPanelName } from "../auth/panelName";
import { designerApi } from "../designerApi";
import { DESIGNER_MENU } from "./designerMenu";

export default function DesignerLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const signOut = async () => {
    try {
      await designerApi.logout();
    } catch {
      /* the sign-in on this computer ends anyway */
    }
    dispatch(logout());
    navigate("/designer/login");
  };

  return (
    <PanelFrame
      basePath="/designer"
      title="Designer panel"
      menu={DESIGNER_MENU}
      account={{ name: readPanelName() || "Designer", role: "Designer", profileTo: "/designer/profile", onSignOut: signOut }}
      controls={
        canSwitchDesignerPanels() ? (
          <BarButton icon={Users} onClick={() => navigate("/designer/select-panel?switch=1", { state: { switch: true } })}>Switch designer</BarButton>
        ) : null
      }
    >
      <Outlet />
    </PanelFrame>
  );
}
