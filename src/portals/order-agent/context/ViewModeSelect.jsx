import { Select } from "../../../shared/ui/ui";
import { useViewMode, VIEW_ITEM, VIEW_ORDER } from "./ViewModeContext";

/** One row per item, or one row per order. The counts in the menu follow the same choice. */
export function ViewModeSelect() {
  const { viewMode, setViewMode } = useViewMode();
  return (
    <Select value={viewMode} onChange={(event) => setViewMode(event.target.value)} aria-label="Show">
      <option value={VIEW_ITEM}>By item</option>
      <option value={VIEW_ORDER}>By order</option>
    </Select>
  );
}
