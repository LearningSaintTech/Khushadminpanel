import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2, ChevronRight, TriangleAlert } from "lucide-react";
import { useModuleAccess } from "../../../../shared/context/ModuleAccessContext";
import { useAdminPath } from "../../../../shared/ui/useAdminPath";
import { Skeleton } from "../../../../shared/ui/ui";
import { Status } from "../community/communityUi";
import { TrendPanel } from "../analytics/AnalyticsChart";
import { NumberBoxes, Panel, Story } from "../analytics/analyticsParts";
import { show } from "../analytics/analyticsFormat";
import { RANGES } from "../analytics/useAnalyticsFilters";
import { useAnalyticsPage } from "../analytics/useAnalyticsPage";
import { APPROVALS, SHOP, WORK, isLong, waited } from "./dashboardParts";
import { useDashboard } from "./useDashboard";

const daysOf = (id) => RANGES.find((r) => r.id === id).days();
const more = "text-[13px] font-semibold text-brand-700 hover:underline";

function Since({ since, before = "" }) {
  if (!since) return null;
  return <span className={`whitespace-nowrap ${isLong(since) ? "font-semibold text-danger" : "text-stone-600"}`}>{before}{waited(since)}</span>;
}

function SectionIcon({ icon, section }) {
  const IconTag = icon;
  return <span data-section={section} className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-100 text-brand-700"><IconTag size={15} aria-hidden /></span>;
}

/** Today so far, against yesterday up to the same minute. */
function Today({ yesterday, chosen, onChoose, round, onCounted }) {
  const ap = useAdminPath();
  const [now] = daysOf("today");
  const today = useAnalyticsPage("overview", { from: now, to: now, channel: "all", compare: "none" });
  const { retry } = today;
  // When the server has counted today again, yesterday has to be cut off at the new time too.
  const counted = today.data?.updatedAt;
  const known = useRef(null);
  useEffect(() => {
    if (known.current && counted && known.current !== counted) onCounted();
    known.current = counted || known.current;
  }, [counted, onCounted]);
  const seen = useRef(round);
  useEffect(() => {
    if (seen.current === round) return;
    seen.current = round;
    retry();
  }, [round, retry]);
  return (
    <section aria-label="Today">
      <div className="mb-1.5 flex flex-wrap items-baseline gap-x-2">
        <h2 className="text-sm font-semibold text-stone-900">Today so far</h2>
        <p className="mr-auto text-[12px] text-stone-600">{yesterday ? "compared with yesterday at the same time" : ""}</p>
        <Link to={ap("analytics/overview")} className={more}>Open analytics</Link>
      </div>
      {today.error ? <p className="rounded-xl border border-line bg-paper p-3 text-stone-600">Today&apos;s numbers could not be loaded. <button type="button" className={more} onClick={retry}>Try again</button></p>
        : today.data ? <NumberBoxes metrics={["gross", "orders", "visits", "conversion"]} totals={today.data.totals} before={yesterday} chosen={chosen} onChoose={onChoose} />
          : <Skeleton className="h-24 rounded-xl" />}
    </section>
  );
}

function Approvals({ approvals, first, refundLimit }) {
  const ap = useAdminPath();
  const names = Object.keys(APPROVALS).filter((name) => name in approvals);
  if (!names.length) return null;
  const total = names.reduce((sum, name) => sum + (approvals[name]?.n || 0), 0);
  const open = names.some((name) => approvals[name]?.more);
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <Panel title="Waiting for approval" actions={<span className="text-[13px] font-semibold text-ink tabular-nums">{total.toLocaleString("en-IN")}{open ? "+" : ""} in all</span>}>
        <ul className="divide-y divide-border/60">
          {names.map((name) => {
            const { label, icon, section, list } = APPROVALS[name];
            const a = approvals[name];
            return (
              <li key={name}>
                <Link to={ap(list)} className="flex min-h-11 items-center gap-2.5 px-3 py-1.5 text-[13px] hover:bg-brand-50/60">
                  <SectionIcon icon={icon} section={section} />
                  <span className="mr-auto min-w-0">
                    <span className="block font-medium text-ink">{label}</span>
                    <span className="block text-[12px] leading-4 text-stone-600">
                      {!a ? "Could not be loaded. Open the page to check." : a.n === 0 ? "Nothing waiting" : <>{a.amount ? `${show(a.amount, "money")}${a.since ? ", " : ""}` : ""}<Since since={a.since} before="oldest " /></>}
                    </span>
                  </span>
                  <span className={`text-[17px] font-semibold tabular-nums ${a?.n ? "text-ink" : "text-stone-400"}`}>{a ? `${a.n.toLocaleString("en-IN")}${a.more ? "+" : ""}` : "—"}</span>
                  <ChevronRight size={15} className="shrink-0 text-stone-400" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      </Panel>
      <Panel title="Waiting the longest">
        {first.length ? (
          <ul className="divide-y divide-border/60">
            {first.map((row) => {
              const { icon, section, label, record } = APPROVALS[row.type];
              const tooMuch = ["refunds", "wallet"].includes(row.type) && refundLimit !== null && row.amount > refundLimit;
              return (
                <li key={row.type + row.id}>
                  <Link to={ap(record(row))} className="flex min-h-11 items-center gap-2.5 px-3 py-1.5 text-[13px] hover:bg-brand-50/60">
                    <SectionIcon icon={icon} section={section} />
                    <span className="mr-auto min-w-0">
                      <span className="block truncate font-medium text-ink">{row.title}</span>
                      <span className="block truncate text-[12px] leading-4 text-stone-600">{label}{row.who ? `, ${row.who}` : ""}{tooMuch ? `, above your ${show(refundLimit, "money")} limit` : ""}</span>
                    </span>
                    <span className="shrink-0 text-right text-[12px] leading-4">
                      {row.amount ? <span className="block text-[13px] font-semibold text-ink tabular-nums">{show(row.amount, "money")}</span> : null}
                      <Since since={row.since} />
                    </span>
                    <ChevronRight size={15} className="shrink-0 text-stone-400" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : <p className="grid flex-1 place-items-center p-6 text-center text-stone-600">Nothing is waiting for approval.</p>}
      </Panel>
    </div>
  );
}

/** Login codes run through a prepaid account; when it is empty nobody can log in. */
function OtpAlert({ alert }) {
  const empty = alert.state === "empty";
  return (
    <p role="alert" className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-[13px] ${empty ? "border-danger/40 bg-danger-bg text-danger" : "border-warning/40 bg-warning-bg text-ink"}`}>
      <TriangleAlert size={18} className="shrink-0" aria-hidden />
      <span>
        <strong className="font-semibold">{empty ? "Login codes are not being sent." : "Login codes are running low."}</strong>{" "}
        {empty ? `The 2Factor balance is used up${alert.failed ? `, and ${alert.failed.toLocaleString("en-IN")} ${alert.failed === 1 ? "code has" : "codes have"} failed so far` : ""}. Recharge 2Factor now.`
          : `Only ${Number(alert.balance || 0).toLocaleString("en-IN")} are left on 2Factor. Recharge soon.`}
      </span>
    </p>
  );
}

function Work({ work }) {
  const ap = useAdminPath();
  const names = Object.keys(WORK).filter((name) => name in work);
  if (!names.length) return null;
  const empty = (name) => (work[name]?.n === 0 ? 1 : 0);
  names.sort((a, b) => empty(a) - empty(b)); // finished work goes last
  return (
    <section aria-label="Work to do">
      <h2 className="mb-1.5 text-sm font-semibold text-stone-900">Work to do</h2>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {names.map((name) => {
          const { label, icon, section, to } = WORK[name];
          const w = work[name];
          const IconTag = empty(name) ? CheckCircle2 : icon;
          return (
            <Link key={name} to={ap(to)} data-section={section} className="flex min-h-[4.75rem] items-center gap-3 rounded-xl border border-border bg-white p-3 shadow-sm transition-colors hover:border-brand-300 hover:bg-brand-50/40">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-100 text-brand-700"><IconTag size={18} aria-hidden /></span>
              <span className="min-w-0">
                <span className={`block text-lg leading-6 font-semibold tabular-nums ${w?.n ? "text-stone-900" : "text-stone-400"}`}>{w ? w.n.toLocaleString("en-IN") : "—"}</span>
                <span className="block text-[12px] leading-4 text-stone-700">{label}</span>
                <span className="block text-[12px] leading-4">{!w ? <span className="text-stone-600">Could not be loaded</span> : w.n === 0 ? <span className="text-stone-600">All done</span> : w.hours ? <span className="text-stone-600">over {w.hours} hours old</span> : <Since since={w.since} before="oldest " />}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function Month({ metric }) {
  const ap = useAdminPath();
  const navigate = useNavigate();
  const [from, to] = daysOf("30d");
  const month = useAnalyticsPage("overview", { from, to, channel: "all", compare: "previous" });
  if (month.error) return <p className="rounded-xl border border-line bg-paper p-3 text-stone-600">The last 30 days could not be loaded. <button type="button" className={more} onClick={month.retry}>Try again</button></p>;
  if (!month.data) return <Skeleton className="h-72 rounded-xl" />;
  return (
    <div className="grid gap-3 lg:grid-cols-3">
      <TrendPanel metric={metric} series={month.data.series} seriesBefore={month.data.seriesBefore} className="lg:col-span-2" />
      <Story title="Last 30 days in short" story={month.data.story} onOpen={(page) => navigate(ap(`analytics/${page}`))} />
    </div>
  );
}

const CHANNEL = { website: "Website", android: "Android", ios: "iPhone" };

function Latest({ rows }) {
  const ap = useAdminPath();
  return (
    <Panel title="Latest orders" actions={<Link to={ap("orders")} className={more}>All orders</Link>}>
      <ul className="divide-y divide-border/60">
        {rows.map((o) => (
          <li key={o.id}>
            <Link to={ap(`orders?open=${o.orderId}`)} className="flex min-h-12 items-center gap-2.5 px-3 py-1.5 text-[13px] hover:bg-brand-50/60">
              <span className="mr-auto min-w-0">
                <span className="block truncate font-medium text-ink">{o.name || o.orderId}{o.city ? `, ${o.city}` : ""}</span>
                <span className="block truncate text-[12px] leading-4 text-stone-600">{waited(o.at)} ago, {o.pieces} {o.pieces === 1 ? "piece" : "pieces"}{CHANNEL[o.channel] ? `, ${CHANNEL[o.channel]}` : ""}</span>
              </span>
              <Status value={o.status} />
              <span className="w-20 shrink-0 text-right leading-4"><span className="block font-semibold text-ink tabular-nums">{show(o.value, "money")}</span><span className="text-[12px] text-stone-600">{o.cod ? "Cash" : "Paid online"}</span></span>
            </Link>
          </li>
        ))}
        {rows.length ? null : <li className="p-6 text-center text-stone-600">No orders yet.</li>}
      </ul>
    </Panel>
  );
}

function Refill({ refill }) {
  const ap = useAdminPath();
  return (
    <Panel title="Products to refill" actions={<Link to={ap("analytics/stock")} className={more}>All stock</Link>}>
      <ul className="divide-y divide-border/60">
        {refill.rows.map((p) => (
          <li key={p.id} className="flex min-h-12 items-center gap-2.5 px-3 py-1.5 text-[13px]">
            {p.image ? <img src={p.image} alt="" loading="lazy" className="h-9 w-9 shrink-0 rounded-md bg-canvas-muted object-cover" /> : <span className="h-9 w-9 shrink-0 rounded-md bg-canvas-muted" />}
            <span className="mr-auto min-w-0">
              <span className="block truncate font-medium text-ink">{p.name}</span>
              <span className="block truncate text-[12px] leading-4 text-stone-600">{p.code}{p.units ? `, ${p.units} sold in 30 days` : ", still being looked at"}</span>
            </span>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[12px] font-semibold ${p.state === "out" ? "bg-danger-bg text-danger" : "bg-warning-bg text-warning"}`}>{p.state === "out" ? "Sold out" : `${p.stock} left`}</span>
          </li>
        ))}
        {refill.rows.length ? null : <li className="p-6 text-center text-stone-600">Nothing needs refilling.</li>}
      </ul>
    </Panel>
  );
}

function ShopTotals({ shop }) {
  const ap = useAdminPath();
  const rows = SHOP.filter(([key]) => shop[key]);
  if (!rows.length) return null;
  return (
    <nav aria-label="Shop totals" className="flex flex-wrap gap-x-5 gap-y-1 rounded-xl border border-line bg-paper px-3 py-2 text-[13px] shadow-sm">
      {rows.map(([key, label, to]) => {
        const { total, active } = shop[key];
        return (
          <Link key={key} to={ap(to)} className="whitespace-nowrap text-stone-600 hover:text-brand-700">
            {label} <strong className="font-semibold text-ink tabular-nums">{total.toLocaleString("en-IN")}</strong>{active < total ? ` (${(total - active).toLocaleString("en-IN")} off)` : ""}
          </Link>
        );
      })}
    </nav>
  );
}

/** What happened today, what needs a yes, what needs hands. Each person sees only their own parts. */
export default function Dashboard() {
  const { canUse, isFullAdmin, loading } = useModuleAccess();
  const may = (key) => !loading && (isFullAdmin || canUse([key]));
  const [chosen, setChosen] = useState("gross");
  const { data, error, round, reload } = useDashboard(may("community"));
  const analytics = may("analytics");
  const work = data && { ...data.work, ...("refill" in data ? { refill: data.refill && { n: data.refill.out + data.refill.low, since: null } } : {}) };
  return (
    <div className="space-y-3">
      <h1 className="sr-only">Dashboard</h1>
      {data?.otpAlert ? <OtpAlert alert={data.otpAlert} /> : null}
      {analytics ? <Today yesterday={data?.yesterday} chosen={chosen} onChoose={setChosen} round={round} onCounted={reload} /> : null}
      {error ? <p role="alert" className="rounded-xl border border-line bg-paper p-3 text-danger">{data ? "The dashboard could not be refreshed. It tries again in a few minutes." : error}</p> : null}
      {data ? (
        <>
          <Approvals approvals={data.approvals} first={data.first} refundLimit={data.refundLimit} />
          <Work work={work} />
        </>
      ) : error ? null : <><Skeleton className="h-80 rounded-xl" /><Skeleton className="h-40 rounded-xl" /></>}
      {analytics ? <Month metric={chosen} /> : null}
      {data?.latest || data?.refill ? (
        <div className={`grid gap-3 ${data.latest && data.refill ? "lg:grid-cols-2" : ""}`}>
          {data.latest ? <Latest rows={data.latest} /> : null}
          {data.refill ? <Refill refill={data.refill} /> : null}
        </div>
      ) : null}
      {data ? <ShopTotals shop={data.shop} /> : null}
    </div>
  );
}
