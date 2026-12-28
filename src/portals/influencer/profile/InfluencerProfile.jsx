import { useCallback, useEffect, useState } from "react";
import { Card } from "../../../shared/ui/NumberCards";
import { OnOff } from "../../../shared/ui/ListBar";
import { PanelRow } from "../../../shared/ui/SidePanel";
import { ErrorState } from "../../../shared/ui/ui";
import { getInfluencerProfile } from "../auth/authApi";

export default function InfluencerProfile() {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(
    () => getInfluencerProfile().then(
      (res) => {
        setProfile(res?.data ?? res);
        setError("");
      },
      (err) => setError(err?.message || "Please try again."),
    ),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  if (error) return <ErrorState title="Could not load your profile" message={error} onRetry={load} />;

  return (
    <div className="space-y-2.5">
      <h1>Profile</h1>
      <Card title="My details">
        {profile ? (
          <dl className="divide-y divide-line">
            <PanelRow label="Name">{profile.name || "—"}</PanelRow>
            <PanelRow label="Phone">{[profile.countryCode, profile.phoneNumber].filter(Boolean).join(" ") || "—"}</PanelRow>
            <PanelRow label="Email">{profile.email || "—"}</PanelRow>
            <PanelRow label="Account"><OnOff on={profile.isActive !== false} /></PanelRow>
          </dl>
        ) : (
          <p className="py-6 text-center text-[13px] text-muted">Loading…</p>
        )}
      </Card>
      <p className="text-[12px] text-muted">To change these details, please contact the Khush team.</p>
    </div>
  );
}
