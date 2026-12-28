import { ChevronRight, MapPin, Package } from "lucide-react";
import { Badge, Skeleton } from "../../../shared/ui/ui";

/** One order in a list. `badges`: { label, tone }. */
export function OrderCard({ code, badges, address, note, amount, payment, onClick }) {
  return (
    <button type="button" onClick={onClick} className="w-full rounded-xl border border-line bg-paper p-3 text-left shadow-card transition-colors hover:border-line-strong">
      <span className="flex items-center gap-1.5">
        <span className="mr-auto truncate text-sm font-semibold text-ink">#{code}</span>
        {badges.map(({ label, tone }) => <Badge key={label} tone={tone}>{label}</Badge>)}
      </span>
      <span className="mt-2 flex gap-2 text-[13px] text-ink-soft">
        <MapPin size={15} className="mt-0.5 shrink-0 text-muted" aria-hidden />
        <span className="line-clamp-2 min-w-0 break-words">{address || "—"}</span>
      </span>
      <span className="mt-2 flex items-center gap-2 border-t border-line pt-2">
        <span className="flex min-w-0 flex-1 items-center gap-1.5 text-[12px] text-muted">
          <Package size={13} aria-hidden /> {note}
        </span>
        {payment ? <span className="text-[12px] font-medium text-muted">{payment}</span> : null}
        <span className="text-base font-semibold text-ink tabular-nums">₹{Number(amount || 0).toFixed(2)}</span>
        <ChevronRight size={16} className="text-subtle" aria-hidden />
      </span>
    </button>
  );
}

export function OrderCardsLoading() {
  return (
    <div className="space-y-2.5" aria-label="Loading">
      {[1, 2, 3].map((i) => (
        <div key={i} className="space-y-2.5 rounded-xl border border-line bg-paper p-3 shadow-card">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-4/5" />
          <Skeleton className="h-3 w-1/4" />
        </div>
      ))}
    </div>
  );
}
