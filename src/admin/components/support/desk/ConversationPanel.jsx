import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { jwtDecode } from "jwt-decode";
import toast from "react-hot-toast";
import { Clock, Loader2, MessageSquareText, Send, StickyNote, Wifi, WifiOff } from "lucide-react";
import { SupportChatMessageBubble } from "../SupportChatMessage";
import { btnPrimary, btnSecondary, inputClass, unwrapData } from "../supportShared";
import { useSupportSocket } from "./useSupportSocket";
import { clearDraft, loadDraft, saveDraft } from "./replyDrafts";

const PAGE = 40;

function staffIdFromToken(token) {
  try {
    const d = jwtDecode(token);
    return String(d.userId || d.id || d.sub || "");
  } catch {
    return "";
  }
}

/** Merge by _id, oldest first. */
function mergeMessages(prev, incoming) {
  const map = new Map(prev.map((m) => [String(m._id), m]));
  for (const m of incoming) if (m?._id) map.set(String(m._id), { ...map.get(String(m._id)), ...m });
  return [...map.values()].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
}

/**
 * Live chat for one ticket (admin + agent panels).
 *
 * Props:
 *  - ticketId, status, channel
 *  - fetchMessages(id, { before, limit }) → API response with { messages, hasOlder }
 *  - sendMessage(id, { message, internal, waitForCustomer }) → API response
 *  - fetchQuickReplies() → API response with { quickReplies: [{ title, text }] }
 *  - onTicketEvent(event, payload) — status / updates for the parent to refresh its header
 *  - onOtherActivity(payload) — something happened in another chat (new, or its last message/status)
 *  - placeholder
 */
export default function ConversationPanel(props) {
  // One instance per chat, so typed text never carries over to another customer.
  return <Conversation key={props.ticketId} {...props} />;
}

function Conversation({
  ticketId,
  status,
  channel,
  fetchMessages,
  sendMessage,
  fetchQuickReplies,
  onTicketEvent,
  onOtherActivity,
  placeholder = "Reply to customer…",
}) {
  const [messages, setMessages] = useState([]);
  const [hasOlder, setHasOlder] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const staffId = staffIdFromToken(useSelector((s) => s.global?.token));
  const [draft] = useState(() => loadDraft(staffId, ticketId));
  const [text, setText] = useState(draft.text);
  const [asNote, setAsNote] = useState(draft.asNote);
  const [sending, setSending] = useState(false);
  const [quickReplies, setQuickReplies] = useState([]);
  const [showQuick, setShowQuick] = useState(false);
  const scrollRef = useRef(null);
  const stickToBottom = useRef(true);
  const keepOffset = useRef(null);

  useEffect(() => {
    saveDraft(staffId, ticketId, { text, asNote });
  }, [staffId, ticketId, text, asNote]);

  const st = String(status || "").toUpperCase();
  const isClosed = st === "CLOSED";
  const isBot = st === "BOT";

  const loadLatest = useCallback(async () => {
    try {
      const res = await fetchMessages(ticketId, { limit: PAGE });
      const data = unwrapData(res) || {};
      stickToBottom.current = true;
      setMessages(mergeMessages([], data.messages || []));
      setHasOlder(Boolean(data.hasOlder));
    } catch (err) {
      toast.error(err?.message || "Failed to load messages");
    } finally {
      setLoading(false);
    }
  }, [fetchMessages, ticketId]);

  useEffect(() => {
    setLoading(true);
    setMessages([]);
    loadLatest();
  }, [loadLatest]);

  useEffect(() => {
    if (!fetchQuickReplies) return;
    fetchQuickReplies()
      .then((res) => setQuickReplies(unwrapData(res)?.quickReplies || []))
      .catch(() => setQuickReplies([]));
  }, [fetchQuickReplies]);

  const loadOlder = async () => {
    if (!messages.length || loadingOlder) return;
    setLoadingOlder(true);
    const el = scrollRef.current;
    keepOffset.current = el ? el.scrollHeight - el.scrollTop : null;
    stickToBottom.current = false;
    try {
      const res = await fetchMessages(ticketId, { before: messages[0]._id, limit: PAGE });
      const data = unwrapData(res) || {};
      setMessages((prev) => mergeMessages(prev, data.messages || []));
      setHasOlder(Boolean(data.hasOlder));
    } catch (err) {
      toast.error(err?.message || "Failed to load older messages");
      keepOffset.current = null;
    } finally {
      setLoadingOlder(false);
    }
  };

  // Keep the view pinned: bottom for new messages, same spot after loading older ones.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (keepOffset.current != null) {
      el.scrollTop = el.scrollHeight - keepOffset.current;
      keepOffset.current = null;
    } else if (stickToBottom.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  const { connected } = useSupportSocket({
    ticketId,
    handlers: {
      "ticket:message": (p) => {
        if (String(p?.ticketId) !== String(ticketId) || !p?.message) return;
        setMessages((prev) => mergeMessages(prev, [p.message]));
      },
      "ticket:status": (p) => {
        if (String(p?.ticketId) === String(ticketId)) onTicketEvent?.("ticket:status", p);
      },
      "ticket:updated": (p) => {
        if (String(p?.ticketId) === String(ticketId)) onTicketEvent?.("ticket:updated", p);
        else onOtherActivity?.(p);
      },
      "ticket:new": (p) => onOtherActivity?.(p),
      // After a reconnect, catch up on anything missed.
      connect: () => {
        if (messages.length) loadLatest();
      },
    },
  });

  const submit = async (waitForCustomer = false) => {
    const message = text.trim();
    if (!message) return;
    setSending(true);
    try {
      const res = await sendMessage(ticketId, {
        message,
        internal: asNote,
        waitForCustomer: !asNote && waitForCustomer,
      });
      const saved = unwrapData(res);
      // Here, not only through setText: the agent may have left this chat while it was sending.
      clearDraft(staffId, ticketId);
      stickToBottom.current = true;
      if (saved?._id) setMessages((prev) => mergeMessages(prev, [saved]));
      setText("");
      if (asNote) setAsNote(false);
      if (!asNote) onTicketEvent?.("sent", { waitForCustomer });
    } catch (err) {
      toast.error(err?.message || "Send failed");
    } finally {
      setSending(false);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-xl border border-border bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-border px-4 py-2 text-[12px] font-semibold text-stone-700">
        <span>Conversation{channel ? ` · ${String(channel).replace("_", " ").toLowerCase()}` : ""}</span>
        <span
          className={`flex items-center gap-1 text-[12px] font-normal ${connected ? "text-emerald-600" : "text-stone-400"}`}
          title={connected ? "Live updates on" : "Live updates off — reload to refresh"}
        >
          {connected ? <Wifi size={12} /> : <WifiOff size={12} />}
          {connected ? "Live" : "Offline"}
        </span>
      </div>

      <div ref={scrollRef} onScroll={onScroll} className="flex-1 space-y-3 overflow-y-auto p-4">
        {hasOlder ? (
          <div className="flex justify-center">
            <button type="button" className={btnSecondary} onClick={loadOlder} disabled={loadingOlder}>
              {loadingOlder ? "Loading…" : "Load older messages"}
            </button>
          </div>
        ) : null}
        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="animate-spin text-stone-400" size={20} />
          </div>
        ) : messages.length === 0 ? (
          <p className="text-center text-[12px] text-stone-400">No messages yet</p>
        ) : (
          messages.map((msg) => <SupportChatMessageBubble key={msg._id} msg={msg} />)
        )}
      </div>

      {isClosed ? (
        <p className="border-t border-border p-3 text-center text-[12px] text-stone-400">
          This conversation is closed.
        </p>
      ) : (
        <div className={`border-t p-3 ${asNote ? "border-amber-300 bg-amber-50/60" : "border-border"}`}>
          {isBot && !asNote ? (
            <p className="mb-2 text-[12px] text-violet-700">
              The AI assistant is handling this chat. Replying takes it over.
            </p>
          ) : null}
          {showQuick && quickReplies.length ? (
            <div className="mb-2 flex max-h-28 flex-wrap gap-1 overflow-y-auto">
              {quickReplies.map((q, i) => (
                <button
                  key={`${q.title}-${i}`}
                  type="button"
                  title={q.text}
                  className="rounded-full border border-border bg-white px-2 py-0.5 text-[12px] text-stone-700 hover:border-brand-400 hover:text-brand-700"
                  onClick={() => {
                    setText((t) => (t ? `${t} ${q.text}` : q.text));
                    setShowQuick(false);
                  }}
                >
                  {q.title}
                </button>
              ))}
            </div>
          ) : null}
          <textarea
            rows={2}
            className={`${inputClass} w-full resize-none text-[12px]`}
            placeholder={asNote ? "Internal note — only staff will see this" : placeholder}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
            disabled={sending}
          />
          <div className="list-foot flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className={`${btnSecondary} flex items-center gap-1 ${showQuick ? "border-brand-400 text-brand-700" : ""}`}
                onClick={() => setShowQuick((v) => !v)}
                disabled={!quickReplies.length}
                title="Quick replies"
              >
                <MessageSquareText size={13} /> Quick
              </button>
              <button
                type="button"
                className={`${btnSecondary} flex items-center gap-1 ${asNote ? "border-amber-400 bg-amber-100 text-amber-900" : ""}`}
                onClick={() => setAsNote((v) => !v)}
                title="Write an internal note instead of a reply"
              >
                <StickyNote size={13} /> {asNote ? "Note on" : "Note"}
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              {!asNote ? (
                <button
                  type="button"
                  className={`${btnSecondary} flex items-center gap-1`}
                  disabled={sending || !text.trim()}
                  onClick={() => submit(true)}
                  title="Send and mark as waiting for the customer's reply"
                >
                  <Clock size={13} /> Send &amp; wait
                </button>
              ) : null}
              <button
                type="button"
                className={`${btnPrimary} flex items-center gap-1`}
                disabled={sending || !text.trim()}
                onClick={() => submit(false)}
              >
                <Send size={13} /> {asNote ? "Save note" : "Send"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
