import { Badge } from "../../../shared/ui/ui";
import { DESIGN_STATUSES } from "./inventoryDisplay";

export function DesignStatus({ status }) {
  const step = DESIGN_STATUSES.find((s) => s.key === String(status || "draft").toLowerCase());
  return <Badge tone={step?.tone}>{step?.label || status}</Badge>;
}
