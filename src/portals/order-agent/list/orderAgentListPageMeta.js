import { getShippingProviderLabel, getStatusLabel } from "../context/StatusOptionsContext";

const SECTION_TITLES = { orders: "All orders", exchange: "Exchange", returns: "Return" };

/** The name at the top of the list: the courier, or the status, or the section itself. */
export function buildOrderAgentListTitle({ section = "orders", statusContext, status = "", provider = "" }) {
  return getShippingProviderLabel(provider, statusContext) || getStatusLabel(section, status, statusContext) || SECTION_TITLES[section];
}
