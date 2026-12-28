import { PanelRow, PanelSection, SidePanel } from "./SidePanel";

const isEmpty = (value) => value === null || value === undefined || value === "" || value === false;

/** Puts a list and its side panel next to each other. */
export function ListWithPanel({ panel, children }) {
  return (
    <div className="list-split flex items-start">
      <div className="min-w-0 flex-1">{children}</div>
      {panel}
    </div>
  );
}

/**
 * A side panel from plain data: `sections` are { title, rows: [[label, value]], text? }.
 * Empty values, and sections left with nothing, are not shown.
 */
export function RecordPanel({ title, subtitle, sections, onClose, footer, children }) {
  const shown = sections
    .map((section) => ({ ...section, rows: (section.rows || []).filter(([, value]) => !isEmpty(value)) }))
    .filter((section) => section.rows.length || !isEmpty(section.text));
  return (
    <SidePanel title={title} subtitle={subtitle} onClose={onClose} footer={footer}>
      {children}
      {shown.map((section) => (
        <PanelSection key={section.title} title={section.title}>
          {section.rows.map(([label, value]) => (
            <PanelRow key={label} label={label}>{value}</PanelRow>
          ))}
          {isEmpty(section.text) ? null : (
            <p className="rounded-lg bg-canvas-muted px-2.5 py-2 text-[13px] leading-5 break-words whitespace-pre-wrap text-ink">{section.text}</p>
          )}
        </PanelSection>
      ))}
    </SidePanel>
  );
}
