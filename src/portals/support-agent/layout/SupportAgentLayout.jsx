import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { Coffee } from "lucide-react";
import { logout } from "../../../shared/store/globalSlice";
import { clearSupportAgentSessionStorage } from "../../../shared/auth/authRole";
import { getMySupportSummary, supportAgentLogout } from "../supportAgentApi";
import { useSupportSocket } from "../../../shared/support/desk/useSupportSocket";
import { clearDraftsOf } from "../../../shared/support/desk/replyDrafts";
import { unwrapData } from "../../../shared/support/supportShared";
import { staffIdFromToken as myIdFromToken } from "../../../shared/auth/staffIdFromToken";
import PanelFrame from "../../../shared/panel/PanelFrame";
import { BarButton } from "../../../shared/ui/ListBar";
import { supportAgentMenu } from "./supportAgentMenu";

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

  const menu = useMemo(() => supportAgentMenu(summary), [summary]);
  const max = summary?.maxOpenPerAgent;
  const state = !connected ? "Offline, reconnecting" : away ? "Away" : "Online";
  const dot = !connected ? "bg-stone-400" : away ? "bg-warning" : "bg-success";

  const controls = (
    <>
      {summary ? (
        <p className="flex flex-wrap items-center gap-x-3 text-[12px] text-muted tabular-nums">
          {max ? <span title="Your recent open chats, and the most you are given at once"><b className="text-ink">{summary.openForLimit ?? summary.open}/{max}</b> load</span> : null}
          <span><b className="text-ink">{summary.unread}</b> unread</span>
          <span title="Customers not given to anyone yet"><b className={summary.queue ? "text-warning" : "text-ink"}>{summary.queue}</b> in queue</span>
        </p>
      ) : null}
      <span role="status" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-soft">
        <span className={`size-2 rounded-full ${dot}`} aria-hidden /> {state}
      </span>
      <BarButton
        icon={Coffee}
        onClick={toggleAway}
        disabled={!connected}
        title={away ? "Start receiving new chats again" : "Stop new chats (your current chats stay with you)"}
      >
        {away ? "Go online" : "Go away"}
      </BarButton>
    </>
  );

  return (
    <PanelFrame
      basePath="/support-agent"
      title="Support panel"
      menu={menu}
      account={{ name: summary?.name || "Support agent", role: "Support agent", onSignOut: handleLogout }}
      controls={controls}
    >
      <Outlet />
    </PanelFrame>
  );
}
