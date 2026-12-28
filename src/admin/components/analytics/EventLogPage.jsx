import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ListBar, ListError, TableMessage } from "../../ui/ListBar";
import { Button } from "../../ui/ui";
import { tableHeadClass, tableScrollShell, thClass } from "../Section/sectionShared";
import { getAnalyticsEventLog } from "../../apis/analyticsApi";

const EVENTS = {
  session_start: "Visit started", app_session_start: "App opened", session_end: "Visit ended", page_view: "Page opened", app_screen_view: "Screen opened",
  route_change: "Page changed", app_route_change: "Screen changed", product_view: "Product viewed", search: "Searched", search_no_results: "Search found nothing",
  add_to_cart: "Added to cart", remove_from_cart: "Removed from cart", cart_view: "Cart opened", cart_quantity_increase: "Cart quantity up", cart_quantity_decrease: "Cart quantity down",
  wishlist_add: "Added to wishlist", wishlist_remove: "Removed from wishlist", checkout_started: "Checkout started", begin_checkout: "Checkout opened",
  payment_initiated: "Payment started", payment_success: "Payment went through", payment_failed: "Payment failed", order_placed: "Order placed", order_cancelled: "Order cancelled",
  order_tracking_view: "Order tracked", coupon_applied: "Coupon used", auth_login_started: "Sign-in started", auth_login_success: "Signed in", auth_login_failed: "Sign-in failed",
  auth_signup_started: "Sign-up started", auth_signup_success: "Signed up", auth_logout: "Signed out", app_install: "App installed", app_first_open: "App opened first time",
  app_backgrounded: "App left", app_foregrounded: "App came back", notification_opened: "Notification opened", api_error: "Server error", network_error: "Network error", ui_exception: "Screen error",
};
const CHANNELS = { website: "Website", android: "Android app", ios: "iPhone app" };
const name = (type) => EVENTS[type] || type.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
const choices = (map, all) => [{ id: "", label: all }, ...Object.entries(map).map(([id, label]) => ({ id, label }))];
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const detail = (e) => e.product || (e.searchQuery && `“${e.searchQuery}”`) || e.orderId || e.meta?.message || e.path || e.screenName || "—";

/** The raw record behind the numbers, one day at a time: for checking that tracking works. */
export default function EventLogPage() {
  const [params, setParams] = useSearchParams();
  const day = params.get("day") || today();
  const type = params.get("type") || "";
  const channel = params.get("channel") || "";
  const user = params.get("user") || "";
  const key = [day, type, channel, user].join("|");
  const [state, setState] = useState({ key: "", events: [], next: null, error: "" });
  const [more, setMore] = useState(false);

  const load = useCallback((before) => getAnalyticsEventLog({ day, type, channel, user, before }).then((res) => {
    if (!res?.success) throw new Error(res?.message);
    return res.data;
  }), [day, type, channel, user]);

  useEffect(() => {
    let live = true;
    load().then(
      (data) => live && setState({ key, events: data.events, next: data.next, error: "" }),
      (error) => live && setState({ key, events: [], next: null, error: error?.message || "The events could not be loaded." }),
    );
    return () => { live = false; };
  }, [key, load]);

  const loading = state.key !== key;
  const apply = (values) => {
    const next = Object.fromEntries(Object.entries({ day, type, channel, user, ...values }).filter(([k, v]) => v && !(k === "day" && v === today())));
    setParams(next, { replace: true });
  };
  const showMore = async () => {
    setMore(true);
    try {
      const data = await load(state.next);
      setState((old) => (old.key === key ? { ...old, events: [...old.events, ...data.events], next: data.next, error: "" } : old));
    } catch (error) {
      setState((old) => ({ ...old, error: error?.message || "The events could not be loaded." }));
    } finally {
      setMore(false);
    }
  };

  return (
    <div className="text-stone-900">
      <ListBar
        title="Event log"
        search={{ value: user, placeholder: "Customer id", onSearch: (value) => apply({ user: value }) }}
        fields={[
          { key: "day", label: "Day", type: "date", value: day, none: today(), wide: true },
          { key: "type", label: "What happened", type: "select", value: type, options: choices(EVENTS, "Everything") },
          { key: "channel", label: "Where", type: "select", value: channel, options: choices(CHANNELS, "Website and apps") },
        ]}
        onApply={apply}
      />
      <ListError>{state.error && !loading ? state.error : ""}</ListError>
      <div className={tableScrollShell}>
        <table className="w-full min-w-[760px] text-[12px]">
          <thead className={tableHeadClass}>
            <tr>
              {["Time", "What happened", "Detail", "Where", "Device", "City", "Customer"].map((h) => <th key={h} className={thClass}>{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {loading || !state.events.length ? (
              <TableMessage columns={7} loading={loading}>No events on this day{type || channel || user ? " with these filters" : ""}.</TableMessage>
            ) : state.events.map((e) => (
              <tr key={e._id}>
                <td className="whitespace-nowrap text-stone-700 tabular-nums">{new Date(e.timestamp).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit" })}</td>
                <td className="font-medium whitespace-nowrap text-stone-900">{name(e.eventType)}</td>
                <td className="max-w-72 truncate text-stone-700" title={String(detail(e))}>{String(detail(e))}</td>
                <td className="whitespace-nowrap text-stone-700">{CHANNELS[e.channel] || e.channel}</td>
                <td className="text-stone-700 capitalize">{e.deviceType || "—"}</td>
                <td className="text-stone-700">{e.city || "—"}</td>
                <td>{e.userId ? <button type="button" className="font-medium text-brand-700 hover:underline" title="Show only this customer" onClick={() => apply({ user: e.userId })}>…{String(e.userId).slice(-6)}</button> : <span className="text-stone-500">Guest</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="list-foot flex items-center gap-2">
        <p className="mr-auto text-[12px] text-stone-500">{loading ? "" : `${state.events.length} newest events shown`}</p>
        {state.next && !loading ? <Button variant="secondary" size="sm" loading={more} onClick={showMore}>Show 50 more</Button> : null}
      </div>
    </div>
  );
}
