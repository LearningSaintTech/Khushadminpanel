import { ChevronLeft, ChevronRight } from "lucide-react";
import { btnOutline } from "./styles";

const PLAIN =
  "rounded-lg border border-border px-2.5 py-1 text-[12px] text-stone-700 transition-colors hover:bg-brand-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50";

/** Prev / Next under a list. `look="plain"` has no arrows; `className` replaces the button style. Children go between the two buttons. */
export function PagerButtons({ prevDisabled, onPrev, nextDisabled, onNext, look = "icon", className, children }) {
  const icon = look === "icon";
  const buttonClass = className || (icon ? btnOutline : PLAIN);
  return (
    <>
      <button type="button" disabled={prevDisabled} onClick={onPrev} className={buttonClass}>
        {icon ? <ChevronLeft className="h-3.5 w-3.5" aria-hidden /> : null}
        Prev
      </button>
      {children}
      <button type="button" disabled={nextDisabled} onClick={onNext} className={buttonClass}>
        Next
        {icon ? <ChevronRight className="h-3.5 w-3.5" aria-hidden /> : null}
      </button>
    </>
  );
}
