import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen } from "lucide-react";
import { ActiveFilters, FilterMenu } from "../../../../shared/ui/FilterMenu";
import { BarButton } from "../../../../shared/ui/ListBar";
import { Alert, Field, Select, Skeleton } from "../../../../shared/ui/ui";
import { useAdminPath } from "../../../../shared/ui/useAdminPath";
import { HoursPanel, TrendPanel } from "./AnalyticsChart";
import { AnalyticsTable } from "./AnalyticsTable";
import { DateMenu, Explain, Funnel, GuideModal, NumberBoxes, Panel, RateList, Story } from "./analyticsParts";
import { METRICS } from "./analyticsGuide";
import { showDay, showRange } from "./analyticsFormat";
import { NOW_ONLY, PAGES } from "./analyticsPages";
import { CHANNEL_OPTIONS, COMPARE_OPTIONS, useAnalyticsFilters } from "./useAnalyticsFilters";
import { useAnalyticsPage } from "./useAnalyticsPage";

const FIELDS = { channel: ["Where", CHANNEL_OPTIONS, "all"], compare: ["Compare with", COMPARE_OPTIONS, "previous"] };
const STOCK_BOXES = { out: "out", low: "low", still: "still", stillValue: "still" };

function Bar({ page, filters, onChange, onGuide }) {
  const [draft, setDraft] = useState({ channel: "all", compare: "previous" });
  const fields = Object.entries(FIELDS).filter(([key]) => key !== "compare" || !page.noTrend);
  const inUse = fields.filter(([key, [, , none]]) => filters[key] !== none);
  const reset = () => onChange(Object.fromEntries(fields.map(([key, [, , none]]) => [key, none])));
  return (
    <div className="rounded-xl border border-line bg-paper px-3 py-1.5 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-[14px] font-semibold text-ink">{page.title}</h1>
        <p className="mr-auto text-[13px] text-stone-600">{page.question}</p>
        <DateMenu filters={filters} onChange={onChange} />
        <FilterMenu count={inUse.length} className="sm:relative" onOpen={() => setDraft({ channel: filters.channel, compare: filters.compare })} onApply={() => onChange(draft)} onReset={reset}>
          {fields.map(([key, [label, options]]) => (
            <Field key={key} label={label} htmlFor={`analytics-${key}`} className="col-span-2">
              <Select id={`analytics-${key}`} value={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })}>
                {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </Select>
            </Field>
          ))}
        </FilterMenu>
        <BarButton icon={BookOpen} onClick={onGuide}>How to read this</BarButton>
      </div>
      {inUse.length ? (
        <div className="mt-1.5">
          <ActiveFilters
            items={inUse.map(([key, [label, options]]) => ({ key, label: `${label}: ${options.find((o) => o.id === filters[key]).label}` }))}
            onRemove={(key) => onChange({ [key]: FIELDS[key][2] })}
            onClear={reset}
          />
        </div>
      ) : null}
    </div>
  );
}

/** Which days are shown, what they are compared with, and how fresh the numbers are. */
function Note({ data, page }) {
  const time = data.updatedAt ? new Date(data.updatedAt).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" }) : null;
  return (
    <p className="px-1 text-[12px] leading-4 text-stone-600">
      {showRange(data.range)}
      {data.compare && !page.noTrend ? `, compared with ${showRange(data.compare)}` : ""}.
      {data.range.running ? " Today is still running, so its numbers will grow." : ""}
      {time ? ` Counted at ${time}${data.updating ? ", updating now" : ""}.` : " Counting for the first time, this takes a moment."}
      {data.readyFrom && data.range.from < data.readyFrom && data.firstDay < data.readyFrom ? ` Days before ${showDay(data.readyFrom, true)} are still being counted.` : ""}
      {data.range.visitDays > 0 && data.range.visitDays < data.range.days ? ` Visits were properly recorded on ${data.range.visitDays} of these ${data.range.days} days; conversion and the steps to an order use only those days.` : ""}
      {page.showsTries && data.triesFrom && data.range.from < data.triesFrom ? ` Unpaid online orders were not kept before ${showDay(data.triesFrom, true)}, so payment success, failed, left while paying and lost at payment use only the days from then on.` : ""}
      {page.note ? ` ${page.note}` : ""}
    </p>
  );
}

/** Every analytics tab. What is on it comes from analyticsPages.js. */
export default function AnalyticsPage({ name }) {
  const page = PAGES[name];
  const navigate = useNavigate();
  const ap = useAdminPath();
  const [filters, change] = useAnalyticsFilters();
  const { data, error, stale, retry } = useAnalyticsPage(name, filters);
  const [chosen, setChosen] = useState(page.boxes[0]);
  const [stockState, setStockState] = useState("");
  const [guide, setGuide] = useState(false);

  const chart = useRef(null);
  const choose = (metric) => {
    setChosen(metric);
    if (page.list) chart.current?.scrollIntoView({ block: "center" });
    if (page.noTrend) setStockState(STOCK_BOXES[metric] || "");
  };
  const trend = data?.series && !NOW_ONLY.includes(chosen);
  const fileName = (key) => `khush-${name}-${key}-${data.range.from}-to-${data.range.to}`;

  return (
    <div className="space-y-2.5 text-stone-900">
      <Bar page={page} filters={filters} onChange={change} onGuide={() => setGuide(true)} />
      {error ? <Alert action={<button type="button" className="font-semibold underline" onClick={retry}>Try again</button>}>{error}</Alert> : null}
      {!data ? (
        error ? null : (
          <div className="space-y-2.5" aria-label="Loading">
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">{page.boxes.map((b) => <Skeleton key={b} className="h-[5.5rem] rounded-xl" />)}</div>
            <Skeleton className="h-72 rounded-xl" />
          </div>
        )
      ) : (
        <div className={`space-y-2.5 transition-opacity ${stale ? "opacity-50" : ""}`} aria-busy={stale}>
          <Note data={data} page={page} />
          {data.story ? <Story story={data.story} onOpen={(to) => navigate(ap(`analytics/${to}`))} /> : null}
          {page.list ? null : (page.groups || [["", page.boxes]]).map(([heading, metrics]) => (
            <section key={heading} aria-label={heading || undefined}>
              {heading ? <h2 className="mb-1 px-1 text-[13px] font-semibold text-ink">{heading}</h2> : null}
              <NumberBoxes metrics={metrics} totals={data.totals} before={data.before} chosen={chosen} onChoose={choose} />
            </section>
          ))}
          <div ref={chart} className="grid gap-2.5 lg:grid-cols-3">
            {trend ? <TrendPanel className="lg:col-span-2" metric={chosen} series={data.series} seriesBefore={data.seriesBefore} /> : null}
            <Panel title={METRICS[chosen].label} className={trend ? "" : "lg:col-span-3"}>
              <Explain metric={chosen} totals={data.totals} before={trend ? data.before : null} />
            </Panel>
          </div>
          {page.list ? page.groups.map(([heading, metrics]) => <RateList key={heading} title={heading} metrics={metrics} totals={data.totals} before={data.before} nowOnly={NOW_ONLY} chosen={chosen} onChoose={choose} />) : null}
          {page.funnel ? <Panel title="From visit to order"><Funnel totals={data.totals} before={data.before} /></Panel> : null}
          <div className="grid gap-2.5 lg:grid-cols-2">
            {page.tables.filter((t) => data.tables[t.key]).map((t) =>
              t.hours ? <HoursPanel key={t.key} table={t} rows={data.tables[t.key]} />
                : <AnalyticsTable key={t.key} table={t} rows={data.tables[t.key]} totals={data.totals} fileName={fileName(t.key)} state={t.states ? stockState : ""} onState={setStockState} />,
            )}
          </div>
        </div>
      )}
      {guide ? <GuideModal page={page} onClose={() => setGuide(false)} /> : null}
    </div>
  );
}
