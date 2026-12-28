import { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import logger from "../../../shared/lib/logger.js";
import PanelFrame from "../../../shared/panel/PanelFrame";
import { selectToken } from "../../../shared/store/globalSelectors";
import { logout } from "../../../shared/store/globalSlice";
import { getInfluencerProfile, logoutInfluencer } from "../auth/authApi";
import { INFLUENCER_MENU } from "./influencerMenu";

const influencerLog = logger.child("influencer");

export default function InfluencerLayout() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const token = useSelector(selectToken);
  const [name, setName] = useState("");

  useEffect(() => {
    let alive = true;
    getInfluencerProfile()
      .then((res) => {
        if (alive) setName((res?.data ?? res)?.name || "");
      })
      .catch(() => {
        // The menu then shows the role instead of the name.
      });
    return () => {
      alive = false;
    };
  }, []);

  const signOut = async () => {
    try {
      if (token) await logoutInfluencer();
    } catch (error) {
      influencerLog.warn("logout failed", { message: error?.message || String(error) });
    }
    dispatch(logout());
    navigate("/influencer/login");
  };

  return (
    <PanelFrame
      basePath="/influencer"
      title="Influencer panel"
      menu={INFLUENCER_MENU}
      account={{ name: name || "Influencer", role: "Influencer", profileTo: "/influencer/profile", onSignOut: signOut }}
    >
      <Outlet />
    </PanelFrame>
  );
}
