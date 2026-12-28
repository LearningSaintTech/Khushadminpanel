import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, CalendarDays, Check, ChevronDown, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { Button, Modal } from "../../../../shared/ui/ui";
import { METRICS, judge } from "./analyticsGuide";
import { difference, show, showRange } from "./analyticsFormat";
import { RANGES } from "./useAnalyticsFilters";

/** A titled box. `wide` takes the full width of the page's two columns. */
export function Panel({ title, actions, wide = false, className = "", children }) {
  return (
    <section className={`flex min-w-0 flex-col rounded-xl border border-line bg-paper shadow-sm ${wide ? "lg:col-span-2" : ""} ${className}`}>
      <header className="flex min-h-10 flex-wrap items-center gap-2 border-b border-brand-200 px-3 py-1.5">
        <h2 className="mr-auto text-[14px] font-semibold text-ink">{title}</h2>
        {actions}
      </header>
      {children}
    </section>
  );
}

export function PanelButton({ icon, label, children, ...props }) {
  const IconTag = icon;
  return (
    <button type="button" title={label} aria-label={label} className="inline-flex h-7 items-center gap-1 rounded-lg border border-line bg-paper px-2 text-[12px] font-medium text-ink-soft transition-colors hover:border-line-strong disabled:opacity-40" {...props}>
      <IconTag size={14} aria-hidden />{children}
    </button>
  );
}

const TONES = {
  good: "bg-success-bg text-success", bad: "bg-danger-bg text-danger", look: "bg-warning-bg text-warning", plain: "bg-canvas-muted text-stone-600",
};
export function Tone({ tone, children }) {
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-[12px] font-semibold whitespace-nowrap ${TONES[tone]}`}>{children}</span>;
}

/** Up or down against the days before; green is better, red is worse, grey when neither. */
function Delta({ metric, now, before }) {
  const { kind, good } = METRICS[metric];
  const diff = difference(now, before, kind);
  if (!diff) return <span className="text-[12px] text-stone-500">{now === null || now === undefined ? "not enough data" : "nothing to compare"}</span>;
  if (Math.abs(diff.value) < 0.05) return <span className="text-[12px] text-stone-500">no change</span>;
  const up = diff.value > 0;
  const Arrow = up ? ArrowUp : ArrowDown;
  const tone = !good ? "text-stone-600" : (good === "up") === up ? "text-success" : "text-danger";
  return (
    <span className={`relative inline-flex items-center gap-0.5 text-[12px] font-semibold ${tone}`}>
      <Arrow size={13} aria-hidden /><span className="sr-only">{up ? "up" : "down"}</span>{diff.text}
    </span>
  );
}

/** The number boxes, all the same size. Choosing one draws it below and explains it. */
export function NumberBoxes({ metrics, totals, before, chosen, onChoose }) {
  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      {metrics.map((metric) => {
        const { label, kind, usual } = METRICS[metric];
        const on = chosen === metric;
        return (
          <button
            key={metric}
            type="button"
            aria-pressed={on}
            onClick={() => onChoose(metric)}
            className={`flex h-full min-h-[5.5rem] flex-col rounded-xl border bg-paper p-3 text-left shadow-sm transition-colors ${on ? "border-brand-500 ring-1 ring-brand-500" : "border-line hover:border-brand-300"}`}
          >
            <span className="text-[12px] leading-4 text-stone-600">{label}</span>
            <span className="mt-1 text-[20px] leading-6 font-semibold text-ink">{show(totals[metric], kind)}</span>
            <span className="mt-auto flex flex-wrap items-center justify-between gap-x-2 pt-1">
              {before ? <Delta metric={metric} now={totals[metric]} before={before[metric]} /> : <span />}
              {usual ? <span className="text-[12px] text-stone-500">usual {usual}</span> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

const VERDICTS = { good: ["good", "Better than usual"], usual: ["plain", "Usual"], look: ["look", "Needs a look"] };

/** Percentages as a list: now, before, the change, and how each compares with its usual range. */
export function RateList({ title, metrics, totals, before, nowOnly, chosen, onChoose }) {
  const head = "px-3 py-1.5 font-semibold whitespace-nowrap";
  return (
    <Panel title={title} wide>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] table-fixed text-[13px]">
          <colgroup><col className="w-[24%]" /><col className="w-[9%]" /><col className="w-[9%]" /><col className="w-[13%]" /><col className="w-[12%]" /><col className="w-[15%]" /><col /></colgroup>
          <thead className="bg-brand-50 text-left text-[12px] text-brand-800">
            <tr><th className={head}>Percentage</th><th className={`${head} text-right`}>Now</th><th className={`${head} text-right`}>Before</th><th className={head}>Change</th><th className={head}>Usual</th><th className={head}>Compared</th><th className={head}>How it is worked out</th></tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {metrics.map((metric) => {
              const { label, usual, sum } = METRICS[metric];
              const verdict = VERDICTS[judge(metric, totals[metric])];
              const past = before && !nowOnly.includes(metric) ? before[metric] : null;
              return (
                <tr key={metric} className={chosen === metric ? "bg-brand-50" : ""}>
                  <td className="px-3 py-1.5"><button type="button" aria-pressed={chosen === metric} className="text-left font-medium text-ink hover:text-brand-700 hover:underline" onClick={() => onChoose(metric)}>{label}</button></td>
                  <td className="px-3 py-1.5 text-right font-semibold text-ink tabular-nums">{show(totals[metric], "percent")}</td>
                  <td className="px-3 py-1.5 text-right text-stone-600 tabular-nums">{show(past, "percent")}</td>
                  <td className="px-3 py-1.5">{past === null || totals[metric] === null ? <span className="text-stone-500">—</span> : <Delta metric={metric} now={totals[metric]} before={past} />}</td>
                  <td className="px-3 py-1.5 text-stone-600">{usual || "—"}</td>
                  <td className="px-3 py-1.5">{verdict ? <Tone tone={verdict[0]}>{verdict[1]}</Tone> : <span className="text-stone-500">{metric.startsWith("again") && totals[metric] === null ? "Too early to say" : "—"}</span>}</td>
                  <td className="px-3 py-1.5 text-stone-600">{sum}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

/** The chosen number in plain words: what it is, how it is worked out, what to do. */
export function Explain({ metric, totals, before }) {
  const { label, kind, means, sum, usual, act } = METRICS[metric];
  return (
    <dl className="space-y-2.5 p-3 text-[13px] leading-5">
      <div><dt className="text-[12px] font-semibold text-stone-500">What it means</dt><dd className="text-ink">{means}</dd></div>
      <div>
        <dt className="text-[12px] font-semibold text-stone-500">How it is worked out</dt>
        <dd className="text-ink">{sum}</dd>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <div><dt className="text-[12px] font-semibold text-stone-500">These days</dt><dd className="font-semibold text-ink">{show(totals[metric], kind)}</dd></div>
        {before ? <div><dt className="text-[12px] font-semibold text-stone-500">Before</dt><dd className="text-ink">{show(before[metric], kind)}</dd></div> : null}
        {usual ? <div><dt className="text-[12px] font-semibold text-stone-500">Usual in online fashion</dt><dd className="text-ink">{usual}</dd></div> : null}
      </div>
      {act ? <div className="rounded-lg bg-brand-50 px-2.5 py-2"><dt className="sr-only">What to do</dt><dd className="text-ink">{act}</dd></div> : null}
      <span className="sr-only">{label}</span>
    </dl>
  );
}

const STEPS = [
  ["visits", "Visited"], ["viewed", "Saw a product"], ["carted", "Added to cart"], ["checkout", "Began checkout"], ["seenOrders", "Ordered"],
];

/** The buying steps as bars, with how many leave between each two, the largest loss marked. */
export function Funnel({ totals, before }) {
  const first = totals.visits || 0;
  const steps = STEPS.map(([key, label], i) => {
    const count = totals[key] || 0;
    const prior = i ? totals[STEPS[i - 1][0]] || 0 : 0;
    return { key, label, count, share: first ? Math.min(100, (100 * count) / first) : 0, stay: i && prior ? (100 * count) / prior : null };
  });
  const measured = steps.filter((s) => s.stay !== null && s.stay <= 100);
  // The first step always loses most people, so it is judged from the product page on.
  const worst = measured.filter((s) => s.key !== "viewed").sort((a, b) => a.stay - b.stay)[0];
  if (!first) return <p className="px-3 py-10 text-center text-stone-500">No visits in these days.</p>;
  return (
    <ol className="space-y-1 p-3">
      {steps.map((s, i) => {
        const was = before?.visits ? (100 * (before[s.key] || 0)) / before.visits : null;
        return (
          <li key={s.key}>
            {i ? (
              <p className={`my-1 flex items-center gap-1 pl-0 text-[12px] sm:pl-36 ${s === worst ? "font-semibold text-danger" : "text-stone-500"}`}>
                <ArrowDown size={12} aria-hidden />
                {s.stay === null || s.stay > 100 ? "not every step was recorded" : `${s.stay.toFixed(0)}% go on, ${(100 - s.stay).toFixed(0)}% leave`}
                {s === worst ? ". The biggest loss after the product page" : ""}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-x-3 sm:flex-nowrap" title={was === null ? undefined : `Before: ${was.toFixed(1)}% of visits`}>
              <span className="w-33 shrink-0 text-[13px] text-ink">{s.label}</span>
              <span className="order-last h-6 w-full min-w-0 rounded bg-brand-50 sm:order-none sm:flex-1" aria-hidden>
                <span className="block h-6 rounded-r bg-brand-500" style={{ width: `${Math.max(0.4, s.share)}%` }} />
              </span>
              <span className="ml-auto w-28 shrink-0 text-right text-[13px] tabular-nums"><strong className="font-semibold text-ink">{show(s.count)}</strong> <span className="text-stone-500">{s.share.toFixed(1)}%</span></span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

const LOOK = { good: [CircleCheck, "text-success"], bad: [TriangleAlert, "text-danger"], look: [TriangleAlert, "text-warning"], plain: [Info, "text-stone-500"] };

/** What happened, in sentences, then what needs a look with a way to the page. */
export function Story({ story, onOpen, title = "In short" }) {
  const rows = [...story.lines, ...story.checks];
  return (
    <Panel title={title}>
      <ul className="divide-y divide-border/60">
        {rows.map((row) => {
          const [IconTag, tone] = LOOK[row.tone];
          return (
            <li key={row.text} className="flex items-start gap-2 px-3 py-2 text-[13px] leading-5 text-ink">
              <IconTag size={15} className={`mt-0.5 shrink-0 ${tone}`} aria-hidden />
              <span className="mr-auto">{row.text}</span>
              {row.page ? <button type="button" className="shrink-0 font-semibold text-brand-700 hover:underline" onClick={() => onOpen(row.page)}>Look</button> : null}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

/** The date list: ready-made ranges first, own dates at the bottom. */
export function DateMenu({ filters, onChange }) {
  const [open, setOpen] = useState(false);
  const [own, setOwn] = useState({ from: filters.from, to: filters.to });
  const root = useRef(null);
  const button = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const away = (event) => !root.current?.contains(event.target) && setOpen(false);
    const key = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  const name = RANGES.find((r) => r.id === filters.range)?.label;
  const wrong = !own.from || !own.to || own.from > own.to;
  const input = "h-8 w-full min-w-0 rounded-lg border border-line px-2 text-[13px] outline-none focus:border-brand-500";
  return (
    <div className="relative" ref={root}>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => { setOwn({ from: filters.from, to: filters.to }); setOpen(!open); }}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-brand-500 bg-brand-50 px-3 text-[13px] font-medium text-brand-800"
      >
        <CalendarDays size={15} aria-hidden /> {name || showRange(filters)} <ChevronDown size={14} aria-hidden />
      </button>
      {open ? (
        <div role="dialog" aria-label="Choose the days" className="absolute top-full left-0 z-40 mt-1.5 w-64 rounded-xl border border-line bg-paper shadow-xl">
          <ul className="p-1.5">
            {RANGES.map((r) => (
              <li key={r.id}>
                <button type="button" aria-pressed={filters.range === r.id} className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[13px] text-ink hover:bg-canvas-muted" onClick={() => { onChange({ range: r.id }); setOpen(false); }}>
                  {r.label}{filters.range === r.id ? <Check size={16} strokeWidth={3} className="text-brand-700" aria-hidden /> : null}
                </button>
              </li>
            ))}
          </ul>
          <form
            className="border-t border-line p-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (wrong) return;
              onChange({ range: "custom", ...own });
              setOpen(false);
            }}
          >
            <p className="mb-1.5 text-[12px] font-semibold text-stone-600">Own dates</p>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" aria-label="From" className={input} value={own.from} onChange={(e) => setOwn({ ...own, from: e.target.value })} />
              <input type="date" aria-label="To" className={input} value={own.to} onChange={(e) => setOwn({ ...own, to: e.target.value })} />
            </div>
            <Button type="submit" size="sm" className="mt-2 w-full" disabled={wrong}>Show these days</Button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

/** Every number of the page with its meaning, for someone new to it. */
export function GuideModal({ page, onClose }) {
  return (
    <Modal title={`How to read ${page.title}`} description={page.question} size="lg" onClose={onClose}>
      <div className="space-y-3 text-[13px] leading-5">
        <p className="rounded-lg bg-brand-50 px-3 py-2 text-ink">Green means better than before, red means worse. “pts” is the plain difference between two percentages: from 20% to 25% is 5 pts. “Usual” is a rough range for online fashion in India, not a target.</p>
        <table className="w-full">
          <thead><tr className="border-b border-line text-left text-[12px] text-stone-500"><th className="py-1.5 pr-3 font-semibold">Number</th><th className="py-1.5 pr-3 font-semibold">What it means</th><th className="hidden py-1.5 font-semibold sm:table-cell">How it is worked out</th></tr></thead>
          <tbody className="divide-y divide-border/60 align-top">
            {page.boxes.map((m) => (
              <tr key={m}>
                <td className="w-40 py-2 pr-3 font-medium text-ink">{METRICS[m].label}{METRICS[m].usual ? <span className="block text-[12px] font-normal text-stone-500">usual {METRICS[m].usual}</span> : null}</td>
                <td className="py-2 pr-3 text-stone-700">{METRICS[m].means}</td>
                <td className="hidden py-2 text-stone-700 sm:table-cell">{METRICS[m].sum}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}
