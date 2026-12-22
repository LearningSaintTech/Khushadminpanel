import { useCallback, useEffect, useRef, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { jwtDecode } from "jwt-decode";
import { Coffee, Headphones, LogOut, Wifi, WifiOff } from "lucide-react";
import { logout } from "../../../redux/GlobalSlice";
import { clearSupportAgentSessionStorage } from "../../../utils/authRole";
import { getMySupportSummary, supportAgentLogout } from "../../apis/supportAgentApi";
import { useSupportSocket } from "../../../admin/components/support/desk/useSupportSocket";
import { clearDraftsOf } from "../../../admin/components/support/desk/replyDrafts";
import { unwrapData } from "../../../admin/components/support/supportShared";

function myIdFromToken(token) {
  try {
    const d = jwtDecode(token);
    return String(d.userId || d.id || d.sub || "");
  } catch {
    return "";
  }
}

export default function SupportAgentLayout() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const token = useSelector((s) => s.global?.token);
  const myId = myIdFromToken(token);
  const [summary, setSummary] = useState(null);
  const [away, setAwayState] = useState(false);

  const loadSummary = useCallback(async () => {
    try {
      const data = unwrapData(await getMySupportSummary());
      setSummary(data);
      setAwayState(Boolean(data?.away));
    } catch {
      /* header stays without numbers */
    }
  }, []);

  useEffect(() => {
    let alive = true;
    getMySupportSummary()
      .then((res) => {
        if (!alive) return;
        const data = unwrapData(res);
        setSummary(data);
        setAwayState(Boolean(data?.away));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const timer = useRef(null);
  const soon = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(loadSummary, 800);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const { connected, setAway } = useSupportSocket({
    handlers: {
      connect: soon,
      "ticket:assigned": (p) => {
        toast.success(p?.reopened ? `Customer came back on ${p?.ticketNumber || "a chat"}` : `New chat assigned${p?.ticketNumber ? `: ${p.ticketNumber}` : ""}`, {
          id: `assigned-${p?.ticketId}`,
        });
        soon();
      },
      "tickets:released": (p) => {
        toast(`${p?.count || "Some"} of your chats were moved to other agents`, { icon: "↪" });
        soon();
      },
      "ticket:sla_breach": (p) => {
        if (p?.agentId && String(p.agentId) === myId) {
          toast.error(`Reply overdue on ${p.ticketNumber || "a chat"}`, { id: `sla-${p.ticketId}`, duration: 10000 });
        }
        soon();
      },
      "queue:changed": soon,
      "ticket:updated": soon,
    },
  });

  const toggleAway = () => {
    const next = !away;
    setAway(next);
    setAwayState(next);
    toast(next ? "You're away — no new chats will be sent to you" : "You're back — new chats can come to you", {
      id: "away-toggle",
    });
    setTimeout(loadSummary, 600);
  };

  const handleLogout = async () => {
    try {
      await supportAgentLogout();
    } catch {
      // proceed with local logout
    }
    clearSupportAgentSessionStorage();
    dispatch(logout());
    navigate("/support-agent/login", { replace: true });
    clearDraftsOf(myId);
  };

  const max = summary?.maxOpenPerAgent;

  return (
    <div className="flex min-h-screen flex-col bg-canvas-muted">
      <header className="sticky top-0 z-20 border-b border-border bg-white px-4 py-3 shadow-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
              <Headphones size={16} />
            </div>
            <div>
              <p className="text-sm font-semibold text-stone-900">Khush Support</p>
              <p className="flex items-center gap-1 text-[10px] text-stone-500">
                {connected ? <Wifi size={10} className="text-emerald-600" /> : <WifiOff size={10} />}
                {!connected ? "Offline — reconnecting" : away ? "Away" : "Online"}
              </p>
            </div>
          </div>

          {summary ? (
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-stone-600">
              <span>
                <b className="text-stone-900">{summary.open}</b> open
                {max ? ` (${summary.openForLimit ?? summary.open} / ${max} recent)` : ""}
              </span>
              <span>
                <b className={summary.unread ? "text-brand-700" : "text-stone-900"}>{summary.unread}</b> unread
              </span>
              <span>
                <b className="text-orange-700">{summary.byStatus?.WAITING_CUSTOMER || 0}</b> waiting on customer
              </span>
              <span>
                <b className={summary.queue ? "text-amber-700" : "text-stone-900"}>{summary.queue}</b> in queue
              </span>
            </div>
          ) : null}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleAway}
              disabled={!connected}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-medium transition disabled:opacity-50 ${
                away ? "border-amber-300 bg-amber-50 text-amber-800" : "border-border text-stone-600 hover:bg-canvas-muted"
              }`}
              title={away ? "Start receiving new chats again" : "Stop new chats (your current chats stay with you)"}
            >
              <Coffee size={14} />
              {away ? "Away — go online" : "Go away"}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-[11px] font-medium text-stone-600 transition hover:bg-canvas-muted"
            >
              <LogOut size={14} />
              Logout
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 p-4">
        <Outlet />
      </main>
    </div>
  );
}
