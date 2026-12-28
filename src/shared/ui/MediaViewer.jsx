import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { inferVariantMediaTypeFromUrl, isVariantVideoMedia, variantMediaUrl } from "../catalog/variantMedia";

const roundButton = "absolute rounded-full bg-white/15 p-2 text-white hover:bg-white/25";

/** `items` may be links, { src, isVideo }, or product media records. */
function toSlides(items) {
  return (Array.isArray(items) ? items : [])
    .map((item) => {
      if (typeof item === "string") return { src: item.trim(), isVideo: inferVariantMediaTypeFromUrl(item.trim()) === "video" };
      if (typeof item?.src === "string") return { src: item.src.trim(), isVideo: Boolean(item.isVideo) };
      return { src: variantMediaUrl(item), isVideo: isVariantVideoMedia(item) };
    })
    .filter((slide) => slide.src);
}

/** Pictures and videos over the whole screen. Arrow keys move, Esc closes. */
export function MediaViewer({ items, start = 0, onClose }) {
  const slides = toSlides(items);
  const count = slides.length;
  const [index, setIndex] = useState(Math.min(Math.max(start, 0), Math.max(count - 1, 0)));
  const slide = slides[index];

  useEffect(() => {
    const onKeyDown = (event) => {
      const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (event.key !== "Escape" && !step) return;
      event.preventDefault();
      if (step) setIndex((i) => (i + step + count) % count);
      else onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [count, onClose]);

  if (!slide) return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Pictures" className="fixed inset-0 z-70 flex items-center justify-center bg-black/85 p-2 sm:p-4">
      <button type="button" className={`${roundButton} top-3 right-3`} onClick={onClose} aria-label="Close"><X size={18} /></button>
      {slide.isVideo ? (
        <video src={slide.src} controls playsInline className="max-h-[88vh] max-w-[92vw] rounded-xl bg-black object-contain" />
      ) : (
        <img src={slide.src} alt="" className="max-h-[88vh] max-w-[92vw] rounded-xl object-contain" />
      )}
      {count > 1 ? (
        <>
          <button type="button" className={`${roundButton} left-2 sm:left-4`} onClick={() => setIndex((index - 1 + count) % count)} aria-label="Previous"><ChevronLeft size={22} /></button>
          <button type="button" className={`${roundButton} right-2 sm:right-4`} onClick={() => setIndex((index + 1) % count)} aria-label="Next"><ChevronRight size={22} /></button>
          <div className="absolute bottom-3 rounded-full bg-black/45 px-3 py-1 text-xs text-white">{index + 1} / {count}</div>
        </>
      ) : null}
    </div>,
    document.body,
  );
}
