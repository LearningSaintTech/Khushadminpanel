import { formatDt } from "./supportShared";
import SafeExternalLink from "../../../components/SafeExternalLink.jsx";
import { getSafeHttpHref } from "../../../utils/safeUrl.util.js";

export function mediaFileUrl(item) {
  if (!item) return null;
  if (typeof item === "string") {
    const trimmed = item.trim();
    return trimmed || null;
  }
  if (typeof item === "object") {
    const url = item.url || item.imageUrl;
    return typeof url === "string" && url.trim() ? url.trim() : null;
  }
  return null;
}

function isMediaPlaceholder(text) {
  const t = String(text || "").trim().toLowerCase();
  return t === "(media)" || t === "[media]";
}

export function collectMessageMedia(msg = {}) {
  const images = [...(msg.images || [])];
  const videos = [...(msg.videos || [])];

  for (const attachment of msg.attachments || []) {
    const url = mediaFileUrl(attachment);
    if (!url) continue;
    const type = String(attachment?.type || "").toLowerCase();
    if (type.startsWith("video")) {
      videos.push({ ...attachment, url });
    } else {
      images.push({ ...attachment, url });
    }
  }

  return { images, videos };
}

export function hasMessageMedia(msg) {
  const { images, videos } = collectMessageMedia(msg);
  return images.length > 0 || videos.length > 0;
}

export function messageDisplayText(msg) {
  const text = String(msg?.message || msg?.text || "").trim();
  if (!text) return null;
  if (isMediaPlaceholder(text) && hasMessageMedia(msg)) return null;
  return text;
}

export function SupportMediaBlock({ images = [], videos = [], className = "" }) {
  const imageItems = images.map((item, i) => ({ item, i, kind: "image" }));
  const videoItems = videos.map((item, i) => ({ item, i, kind: "video" }));
  const items = [...imageItems, ...videoItems];

  if (!items.length) return null;

  return (
    <div className={`space-y-1.5 ${className || "mt-1.5"}`.trim()}>
      {items.map(({ item, i, kind }) => {
        const url = getSafeHttpHref(mediaFileUrl(item));
        if (!url) return null;
        if (kind === "video") {
          return (
            <video
              key={`video-${i}-${url}`}
              src={url}
              controls
              className="max-h-40 max-w-full rounded-lg border border-black/10 bg-black/5"
              preload="metadata"
            />
          );
        }
        return (
          <SafeExternalLink key={`image-${i}-${url}`} href={url}>
            <img
              src={url}
              alt=""
              className="max-h-40 max-w-full rounded-lg border border-black/10 object-cover"
              loading="lazy"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </SafeExternalLink>
        );
      })}
    </div>
  );
}

const DELIVERY_LABEL = { sent: "Sent", delivered: "Delivered", read: "Read", failed: "Not delivered" };

export function SupportChatMessageBubble({ msg }) {
  const sender = String(msg.senderType || msg.senderRole || "").toUpperCase();
  const isNote = sender === "NOTE" || msg.internal === true;
  const isBot = sender === "BOT";
  const isStaff = sender === "AGENT" || sender === "ADMIN" || isBot;
  const isSystem = sender === "SYSTEM";
  const text = messageDisplayText(msg);
  const { images, videos } = collectMessageMedia(msg);
  const options = Array.isArray(msg.options) ? msg.options : [];
  const delivery = msg.delivery?.status ? DELIVERY_LABEL[msg.delivery.status] || msg.delivery.status : null;

  if (isSystem && !options.length) {
    return (
      <div className="flex justify-center">
        <div className="max-w-[90%] rounded-full bg-stone-100 px-3 py-1 text-center text-[10px] text-stone-600">
          {text || "System update"}
          <span className="ml-1 text-stone-400">{formatDt(msg.createdAt)}</span>
        </div>
      </div>
    );
  }

  if (isNote) {
    return (
      <div className="flex justify-center">
        <div className="w-[90%] rounded-lg border border-dashed border-amber-300 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
          <p className="mb-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-700">
            Internal note · not sent to customer
          </p>
          {text ? <p className="whitespace-pre-wrap">{text}</p> : null}
          <SupportMediaBlock images={images} videos={videos} />
          <p className="mt-1 text-[9px] text-amber-600">{formatDt(msg.createdAt)}</p>
        </div>
      </div>
    );
  }

  const bubble = isBot
    ? "bg-violet-50 text-violet-950 ring-1 ring-violet-200"
    : isStaff || isSystem
      ? "bg-brand-600 text-white"
      : "bg-canvas-muted text-stone-800";
  const meta = isBot ? "text-violet-400" : isStaff ? "text-brand-100" : "text-stone-400";

  return (
    <div className={`flex ${isStaff || isSystem ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[85%] rounded-xl px-3 py-2 text-[11px] ${bubble}`}>
        {isBot ? <p className="mb-0.5 text-[9px] font-semibold uppercase tracking-wide text-violet-500">AI assistant</p> : null}
        {text ? <p className="whitespace-pre-wrap">{text}</p> : null}
        <SupportMediaBlock images={images} videos={videos} />
        {options.length ? (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {options.map((o, i) => (
              <span
                key={`${o.value || o.label}-${i}`}
                title={o.url || o.value}
                className="rounded-full border border-current/30 bg-white/70 px-2 py-0.5 text-[10px] text-violet-800"
              >
                {o.label}
              </span>
            ))}
          </div>
        ) : null}
        {!text && !images.length && !videos.length && !options.length ? (
          <p className="whitespace-pre-wrap italic opacity-70">Empty message</p>
        ) : null}
        <p className={`mt-1 text-[9px] ${meta}`}>
          {formatDt(msg.createdAt)} · {isBot ? "AI" : sender || "USER"}
          {msg.channel && msg.channel !== "WEB" ? ` · ${String(msg.channel).toLowerCase()}` : ""}
          {delivery ? ` · ${delivery}` : ""}
        </p>
        {msg.delivery?.status === "failed" && msg.delivery?.error ? (
          <p className="mt-0.5 text-[9px] text-red-200">{msg.delivery.error}</p>
        ) : null}
      </div>
    </div>
  );
}
