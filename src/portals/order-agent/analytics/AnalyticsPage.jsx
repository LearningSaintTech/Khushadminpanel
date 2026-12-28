import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { BarButton, ListBar, ListError } from "../../../shared/ui/ListBar";
import { NumberCards } from "../../../shared/ui/NumberCards";
import { Select } from "../../../shared/ui/ui";
import { ORDER_AGENT_SECTION_PATHS } from "../constants";
import { buildAnalyticsCardsForSection, useOrderAgentStatusOptions } from "../context/StatusOptionsContext";
import { ViewModeSelect } from "../context/ViewModeSelect";

const SECTIONS = [
  { key: "orders", label: "Orders" },
  { key: "exchange", label: "Exchange" },
  { key: "returns", label: "Return" },
];

/** How many orders are in each status now. A box opens that list. */
export default function AnalyticsPage() {
  const navigate = useNavigate();
  const { countsLoading, countsError, statusCounts, sectionTotals, staleCount, staleThresholdHours, refreshSidebarCounts, orders, exchange, returns } =
    useOrderAgentStatusOptions();
  const [section, setSection] = useState("orders");
  const path = ORDER_AGENT_SECTION_PATHS[section];

  const cards = useMemo(
    () => buildAnalyticsCardsForSection(section, { statusCounts, statusOptions: { orders, exchange, returns } }),
    [section, statusCounts, orders, exchange, returns],
  );

  return (
    <div>
      <ListBar
        title="Status counts"
        lead={
          <div className="flex gap-2">
            <Select value={section} onChange={(event) => setSection(event.target.value)} aria-label="Orders, exchange or return">
              {SECTIONS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </Select>
            <ViewModeSelect />
          </div>
        }
      >
        <BarButton icon={RefreshCw} onClick={() => refreshSidebarCounts()} disabled={countsLoading} aria-label="Refresh" title="Refresh" />
      </ListBar>
      <ListError>{countsError}</ListError>
      <NumberCards
        loading={countsLoading}
        items={[
          { label: "Total", value: sectionTotals[section] ?? 0, onClick: () => navigate(path) },
          ...(section === "orders"
            ? [{ label: "Late", value: staleCount ?? 0, note: `Confirmed for over ${staleThresholdHours ?? 24} hours`, onClick: () => navigate(ORDER_AGENT_SECTION_PATHS.stale) }]
            : []),
          ...cards.map((card) => ({
            label: card.label,
            value: card.count,
            onClick: () => navigate(`${path}?status=${encodeURIComponent(card.status)}`),
          })),
        ]}
      />
    </div>
  );
}
