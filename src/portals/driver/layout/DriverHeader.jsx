import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import toast from "react-hot-toast";
import { Avatar, Select } from "../../../shared/ui/ui";
import { driverToggleOnline, driverGetProfile } from "../driverApi";
import { useNotification } from "../../../shared/context/NotificationContext";
import { anyErrorText } from "../../../shared/api/errorText";

function NotificationBadge({ count }) {
  if (!count || count <= 0) return null;
  return (
    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-danger-600 text-white text-xs font-medium">
      {count > 99 ? "99+" : count}
    </span>
  );
}

export default function DriverHeader() {
  const [profile, setProfile] = useState(null);
  const [online, setOnline] = useState(true);
  const [saving, setSaving] = useState(false);
  const { unreadCount, refreshUnreadCount } = useNotification();

  useEffect(() => {
    refreshUnreadCount().catch(() => {});
  }, [refreshUnreadCount]);

  useEffect(() => {
    driverGetProfile()
      .then((res) => {
        const data = res?.data ?? res;
        setProfile(data);
        if (typeof data?.isOnline === "boolean") setOnline(data.isOnline);
      })
      .catch(() => {});
  }, []);

  const changeOnline = async (next) => {
    setSaving(true);
    try {
      await driverToggleOnline(next);
      setOnline(next);
    } catch (err) {
      toast.error(anyErrorText(err, "Could not change this. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper">
      <div className="mx-auto flex h-14 max-w-xl items-center gap-2.5 px-3">
        {profile?.profileImage ? (
          <img src={profile.profileImage} alt="" className="size-9 rounded-full object-cover" />
        ) : (
          <Avatar name={profile?.name || "Driver"} size={36} />
        )}
        <p className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{profile?.name || "Driver"}</p>
        <span className={`size-2 shrink-0 rounded-full ${online ? "bg-success-600" : "bg-line-strong"}`} aria-hidden />
        <Select
          value={online ? "yes" : "no"}
          disabled={saving}
          onChange={(event) => changeOnline(event.target.value === "yes")}
          aria-label="Taking new orders"
          className="w-36"
        >
          <option value="yes">Taking orders</option>
          <option value="no">Not taking</option>
        </Select>
        <Link to="/driver/notifications" className="relative grid size-9 shrink-0 place-items-center rounded-lg border border-line text-ink-soft" aria-label="Notifications">
          <Bell size={17} aria-hidden />
          <NotificationBadge count={unreadCount} />
        </Link>
      </div>
    </header>
  );
}
