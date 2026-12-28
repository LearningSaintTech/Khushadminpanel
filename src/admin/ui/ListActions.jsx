/** A list's main buttons (Create, Add, Refresh), at the right end of its title bar. */
export function ListActions({ children }) {
  return <div className="list-actions flex flex-wrap items-center gap-2">{children}</div>;
}
