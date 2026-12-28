import { useState } from "react";
import { Area, Bar, BarChart, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartLine, Table2 } from "lucide-react";
import { METRICS } from "./analyticsGuide";
import { show, showDay, showMonth, showShort, showWeekday } from "./analyticsFormat";
import { Panel, PanelButton } from "./analyticsParts";

const NOW = "#257de0";
const BEFORE = "#a3a3a3";
const TICK = { fontSize: 12, fill: "#5a626d" };

const pointName = (day, size, long) => {
  if (size === "month") return showMonth(day);
  if (size === "week") return long ? `Week from ${showDay(day, true)}` : showDay(day);
  return long ? showWeekday(day) : showDay(day);
};

function Tip({ active, payload, size, kind }) {
  const row = active && payload?.[0]?.payload;
  if (!row) return null;
  return (
    <div className="rounded-lg border border-line bg-paper px-3 py-2 text-[12px] shadow-lg">
      <p className="flex items-center gap-2"><span className="h-0.5 w-3" style={{ background: NOW }} aria-hidden /><strong className="text-[13px] font-semibold text-ink">{show(row.now, kind)}</strong><span className="text-stone-600">{pointName(row.day, size, true)}</span></p>
      {row.dayBefore ? <p className="mt-1 flex items-center gap-2"><span className="h-0.5 w-3" style={{ background: BEFORE }} aria-hidden /><strong className="font-semibold text-ink">{show(row.before, kind)}</strong><span className="text-stone-600">{pointName(row.dayBefore, size, true)}</span></p> : null}
    </div>
  );
}

const Key = ({ colour, children }) => <span className="inline-flex items-center gap-1.5 text-[12px] text-stone-600"><span className="h-0.5 w-4" style={{ background: colour }} aria-hidden />{children}</span>;

/** A value with nothing on either side has no line to sit on, so it gets a dot. */
const loneDot = (rows, name, colour) =>
  function LoneDot({ cx, cy, index }) {
    const alone = rows[index]?.[name] !== null && (rows[index - 1]?.[name] ?? null) === null && (rows[index + 1]?.[name] ?? null) === null;
    return alone && cy !== null && cy !== undefined ? <circle key={index} cx={cx} cy={cy} r={4} fill={colour} /> : <g key={index} />;
  };

/** One number over the chosen days, against the days before. The same values are one click away as a table. */
export function TrendPanel({ metric, series, seriesBefore, className }) {
  const [asTable, setAsTable] = useState(false);
  const { label, kind } = METRICS[metric];
  const { size } = series;
  const rows = series.points.map((p, i) => ({ day: p.day, now: p[metric] ?? null, before: seriesBefore?.points[i]?.[metric] ?? null, dayBefore: seriesBefore?.points[i]?.day }));
  const empty = rows.every((r) => r.now === null);
  return (
    <Panel
      title={`${label} by ${size}`}
      className={className}
      actions={
        <>
          {seriesBefore ? <><Key colour={NOW}>These days</Key><Key colour={BEFORE}>Before</Key></> : null}
          <PanelButton icon={asTable ? ChartLine : Table2} label={asTable ? "Show as a chart" : "Show as a table"} onClick={() => setAsTable(!asTable)} />
        </>
      }
    >
      {asTable ? (
        <div className="h-64 overflow-auto">
          <table className="w-full text-[13px]">
            <thead className="sticky top-0 bg-brand-50"><tr className="text-left text-[12px] text-stone-600"><th className="px-3 py-1.5 font-semibold">{size === "day" ? "Day" : size === "week" ? "Week from" : "Month"}</th><th className="px-3 py-1.5 text-right font-semibold">These days</th>{seriesBefore ? <th className="px-3 py-1.5 text-right font-semibold">Before</th> : null}</tr></thead>
            <tbody className="divide-y divide-border/60">
              {rows.map((r) => <tr key={r.day}><td className="px-3 py-1">{size === "day" ? showWeekday(r.day) : pointName(r.day, size)}</td><td className="px-3 py-1 text-right tabular-nums">{show(r.now, kind)}</td>{seriesBefore ? <td className="px-3 py-1 text-right text-stone-600 tabular-nums">{show(r.before, kind)}</td> : null}</tr>)}
            </tbody>
          </table>
        </div>
      ) : empty ? (
        <p className="grid h-64 place-items-center px-3 text-center text-stone-500">Not enough data to draw this number for these days.</p>
      ) : (
        <div className="h-64 px-1 pt-3 pb-1" role="img" aria-label={`${label} by ${size}`}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={rows} margin={{ top: 4, right: 16, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="#e7e7e7" />
              <XAxis dataKey="day" tickFormatter={(d) => pointName(d, size)} tick={TICK} tickLine={false} axisLine={{ stroke: "#c2c2c2" }} minTickGap={28} />
              <YAxis width={56} tick={TICK} tickLine={false} axisLine={false} tickFormatter={(v) => showShort(v, kind)} allowDecimals={kind !== undefined} domain={[0, "auto"]} />
              <Tooltip content={<Tip size={size} kind={kind} />} cursor={{ stroke: "#868e99", strokeWidth: 1 }} />
              {seriesBefore ? <Line dataKey="before" type="linear" stroke={BEFORE} strokeWidth={2} dot={loneDot(rows, "before", BEFORE)} activeDot={{ r: 4, stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false} /> : null}
              <Area dataKey="now" type="linear" stroke={NOW} strokeWidth={2} fill={NOW} fillOpacity={0.1} dot={loneDot(rows, "now", NOW)} activeDot={{ r: 4, fill: NOW, stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  );
}

/** The 24 hours of the day as columns. */
export function HoursPanel({ table, rows }) {
  const value = table.columns[1];
  const byHour = new Map(rows.map((r) => [Number(r.k), value.read(r)]));
  const data = Array.from({ length: 24 }, (_, h) => ({ h, name: table.columns[0].read({ k: h }), n: byHour.get(h) || 0 }));
  const best = data.reduce((a, b) => (b.n > a.n ? b : a));
  return (
    <Panel title={table.title} wide={table.wide} actions={best.n ? <span className="text-[12px] text-stone-600">Busiest: {best.name}</span> : null}>
      <div className="h-52 px-1 pt-3 pb-1" role="img" aria-label={`${table.title}. Busiest hour: ${best.name}, ${show(best.n)}.`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="#e7e7e7" />
            <XAxis dataKey="name" tick={TICK} tickLine={false} axisLine={{ stroke: "#c2c2c2" }} minTickGap={16} />
            <YAxis width={48} tick={TICK} tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={(v) => showShort(v, "number")} />
            <Tooltip cursor={{ fill: "#f0f2f5" }} content={({ active, payload }) => (active && payload?.[0] ? <div className="rounded-lg border border-line bg-paper px-3 py-2 text-[12px] shadow-lg"><strong className="text-[13px] font-semibold text-ink">{show(payload[0].value)}</strong> <span className="text-stone-600">{value.label.toLowerCase()}, {payload[0].payload.name}</span></div> : null)} />
            <Bar dataKey="n" fill={NOW} maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}
