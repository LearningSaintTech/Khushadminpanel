/**
 * A list page as one block that fills the screen: a bar on top, the list (the only part that
 * scrolls), page buttons at the bottom, and the open record docked on the right (`<SidePanel docked>`).
 */
export function ListWorkspace({ toolbar, footer, panel, children }) {
  return (
    <div className="flex h-full min-h-[440px] rounded-xl border border-line bg-paper shadow-sm">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex min-h-10 shrink-0 flex-wrap items-center gap-2 rounded-t-[11px] border-b border-brand-100 bg-brand-50 px-3 py-1">{toolbar}</div>
        <div className="scrollbar-thin min-h-0 flex-1 overflow-auto">{children}</div>
        <div className="flex min-h-10 shrink-0 flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-1">{footer}</div>
      </div>
      {panel}
    </div>
  );
}
