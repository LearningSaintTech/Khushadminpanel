import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Edit3, LogOut } from "lucide-react";
import { PanelRow } from "../../../shared/ui/SidePanel";
import { Avatar, ErrorState } from "../../../shared/ui/ui";
import { DriverPage, bigButton, bigButtonLight } from "../layout/DriverPage";
import { driverGetProfile, driverLogout } from "../driverApi";
import { logout } from "../../../shared/store/globalSlice";
import { anyErrorText } from "../../../shared/api/errorText";

export default function ProfileScreen() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [logoutLoading, setLogoutLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    driverGetProfile()
      .then((res) => {
        if (cancelled) return;
        const data = res?.data ?? res ?? {};
        setProfile(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(anyErrorText(err, "Failed to load profile"));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const handleLogout = async () => {
    setLogoutLoading(true);
    try {
      await driverLogout();
    } catch {
      // Still clear local state even if API fails (e.g. token expired)
    } finally {
      dispatch(logout());
      sessionStorage.removeItem("driverUserId");
      sessionStorage.removeItem("driverPhone");
      setLogoutLoading(false);
      navigate("/driver/login", { replace: true });
    }
  };

  if (error && !profile) {
    return (
      <DriverPage title="Profile">
        <ErrorState title="Could not load your profile" message={error} />
      </DriverPage>
    );
  }

  const text = (...parts) => parts.filter(Boolean).join(", ") || "—";
  return (
    <DriverPage title="Profile">
      <section className="rounded-xl border border-line bg-paper p-3 shadow-card">
        <div className="flex items-center gap-3 pb-3">
          {profile?.profileImage ? (
            <img src={profile.profileImage} alt="" className="size-14 rounded-full object-cover" />
          ) : (
            <Avatar name={profile?.name || "Driver"} size={56} />
          )}
          <div className="min-w-0">
            <p className="truncate font-semibold text-ink">{loading ? "Loading…" : profile?.name || "No name yet"}</p>
            <p className="text-[13px] text-muted">{[profile?.countryCode || "+91", profile?.phoneNumber].join(" ")}</p>
          </div>
        </div>
        <div className="divide-y divide-line border-t border-line pt-1 [&>div]:py-2">
          <PanelRow label="Email">{text(profile?.email)}</PanelRow>
          <PanelRow label="Address">{text(profile?.address, profile?.city, profile?.pinCode)}</PanelRow>
          <PanelRow label="Licence">{text(profile?.licenseNumber)}</PanelRow>
          <PanelRow label="Licence valid until">{profile?.licenseExpiry ? new Date(profile.licenseExpiry).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—"}</PanelRow>
          <PanelRow label="Bike number">{text(profile?.bikeNumber)}</PanelRow>
          <PanelRow label="Bike">{text(profile?.bikeBrand, profile?.bikeModel)}</PanelRow>
        </div>
      </section>
      <button type="button" onClick={() => navigate("/driver/edit-profile")} className={bigButton}>
        <Edit3 size={17} aria-hidden /> Edit profile
      </button>
      <button type="button" onClick={handleLogout} disabled={logoutLoading} className={bigButtonLight}>
        <LogOut size={17} aria-hidden /> {logoutLoading ? "Signing out…" : "Sign out"}
      </button>
    </DriverPage>
  );
}
