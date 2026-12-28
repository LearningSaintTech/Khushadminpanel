import { useMemo } from "react";
import { getStatusCount, useOrderAgentStatusOptions } from "../context/StatusOptionsContext";
import {
  defaultAllStatusLabel,
  formatSectionStatusOption,
  formatStatusWithCount,
  stripStatusMetaSuffix,
} from "./statusDisplayLabels";

function mapStatusOption(opt, section, countCtx) {
  if (!opt.value) {
    const total = countCtx.sectionTotals?.[section] ?? 0;
    const base = stripStatusMetaSuffix(opt.label) || defaultAllStatusLabel(section);
    return {
      value: "",
      label: formatStatusWithCount(base, total, { loading: countCtx.countsLoading }),
    };
  }
  const count = getStatusCount(section, opt.value, countCtx);
  const label = formatSectionStatusOption(opt, count, section, {
    countsLoading: countCtx.countsLoading,
  });
  // Exchange and return have two kinds of status: of the item, and of the customer's request.
  return { value: opt.value, label: opt.kind === "document" ? `Request: ${label}` : label };
}

/** Status + shipping provider options with live counts for filter dropdowns. */
export function useOrderAgentFilterOptions(section = "orders") {
  const ctx = useOrderAgentStatusOptions();

  const statusOptions = useMemo(() => {
    const list =
      section === "exchange"
        ? ctx.exchange
        : section === "returns"
          ? ctx.returns
          : ctx.orders;
    if (!Array.isArray(list)) return [{ value: "", label: defaultAllStatusLabel(section) }];

    const countCtx = {
      statusCounts: ctx.statusCounts,
      sectionTotals: ctx.sectionTotals,
      countsLoading: ctx.countsLoading,
    };

    return list.map((opt) => mapStatusOption(opt, section, countCtx));
  }, [section, ctx]);

  const providerOptions = useMemo(() => {
    const list = Array.isArray(ctx.shippingProviders) ? ctx.shippingProviders : [];
    return list.map((opt) => {
      if (!opt.value) return { value: "", label: opt.label || "All carriers" };
      const count = ctx.countsLoading
        ? null
        : (ctx.providerCounts?.get(String(opt.value).toUpperCase()) ?? 0);
      const suffix = count == null ? "" : ` (${count})`;
      return { value: opt.value, label: `${opt.label}${suffix}` };
    });
  }, [ctx]);

  return {
    statusOptions,
    providerOptions,
    countsLoading: ctx.countsLoading,
    optionsLoading: ctx.loading,
  };
}

