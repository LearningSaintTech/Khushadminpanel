const CONTROLS = "button,a,input,select,textarea,label,[data-no-row-click]";

/**
 * Props for a table row that opens the side panel. Buttons, links and fields inside the row keep
 * their own click, and selecting text does not open it.
 */
export function rowPanelProps({ open, onToggle, label }) {
  return {
    tabIndex: 0,
    "aria-label": label,
    "aria-expanded": open,
    onClick: (event) => {
      if (event.target.closest(CONTROLS) || String(window.getSelection() || "")) return;
      onToggle();
    },
    onKeyDown: (event) => {
      if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      onToggle();
    },
    className: `cursor-pointer transition-colors ${open ? "bg-brand-50" : "hover:bg-brand-50/40"}`,
  };
}
