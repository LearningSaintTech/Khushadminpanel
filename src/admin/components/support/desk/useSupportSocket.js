import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { io } from "socket.io-client";
import { getSocketUrl } from "../../../../utils/apiConfig";

/**
 * Live support events for staff (admin panel + agent panel).
 *
 * Backend rooms: every support staff socket is in "staff:support"; a ticket's chat is in
 * "ticket:<id>" (join with ticketId). Events handled:
 *   ticket:message   { ticketId, message }       new chat line (internal notes arrive via staff room)
 *   ticket:status    { ticketId, status, ... }   status change
 *   ticket:updated   { ticketId, ... }           list rows changed (last message, unread, csat)
 *   ticket:new       { ticketId, status, channel }
 *   ticket:assigned  { ticketId, ... }           (agent) a chat was given to you
 *   ticket:sla_breach{ ticketId, ticketNumber, priority, agentId }
 *   tickets:released { count }                   (agent) your chats were moved
 *   queue:changed    { ticketId }
 *   agent:presence   { agentId, online, away }
 *
 * `handlers` may change every render; the latest version is always used.
 * Returns { connected, setAway(bool) }.
 */
export function useSupportSocket({ ticketId = null, handlers = {}, enabled = true } = {}) {
  const token = useSelector((s) => s.global?.token);
  const handlersRef = useRef(handlers);
  useLayoutEffect(() => {
    handlersRef.current = handlers;
  });
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const url = getSocketUrl();
    if (!enabled || !token || !url) return undefined;
    const socket = io(url, { auth: { token }, transports: ["websocket", "polling"] });
    socketRef.current = socket;

    const events = [
      "ticket:message",
      "ticket:status",
      "ticket:updated",
      "ticket:new",
      "ticket:assigned",
      "ticket:sla_breach",
      "tickets:released",
      "queue:changed",
      "agent:presence",
      "ticket:error",
    ];
    const bound = events.map((ev) => {
      const fn = (payload) => handlersRef.current?.[ev]?.(payload);
      socket.on(ev, fn);
      return [ev, fn];
    });

    socket.on("connect", () => {
      setConnected(true);
      handlersRef.current?.connect?.();
    });
    socket.on("disconnect", () => setConnected(false));

    return () => {
      bound.forEach(([ev, fn]) => socket.off(ev, fn));
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [token, enabled]);

  // Join / leave the ticket room (re-join after reconnects).
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !ticketId) return undefined;
    const join = () => socket.emit("ticket:join", { ticketId });
    if (socket.connected) join();
    socket.on("connect", join);
    return () => {
      socket.off("connect", join);
      socket.emit("ticket:leave", { ticketId });
    };
  }, [ticketId, connected]);

  const setAway = (away) => socketRef.current?.emit("agent:away", { away: Boolean(away) });

  return { connected, setAway };
}
