import { show, showMonth } from "./analyticsFormat";

const CHANNEL_NAMES = { website: "Website", android: "Android app", ios: "iPhone app" };
/** A percentage over fewer than this many says little; it is shown in grey with its count. */
export const FEW = 5;

const share = (part, whole) => (whole > 0 ? (100 * (part || 0)) / whole : null);
const hourName = (k) => {
  const h = Number(k);
  return `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`;
};

/** Column builders. `read` gives the plain value (for sorting and export), `kind` how it is shown. */
const num = (key, label, kind = "number", more) => ({ key, label, kind, read: (row) => row[key] || 0, ...more });
const rate = (key, label, part, whole, more) => ({ key, label, kind: "percent", read: (row) => share(row[part], row[whole]), whole: (row) => row[whole] || 0, ...more });
/** This row out of the whole table. `sums(part)` is given by the table. */
const part = (of, label = "Share", more) => ({ key: `share-${of}`, label, kind: "percent", read: (row, sums) => share(row[of], sums(of)), ...more });
/** Never above 100: more sales than views means the views were not recorded. */
const turned = (key, label, from) => ({ key, label, kind: "percent", read: (row) => (row.items > row[from] ? null : share(row.items, row[from])), whole: (row) => row[from] || 0 });
const rto = { key: "rto", label: "Came back undelivered", kind: "percent", read: (row) => share(row.rto, (row.arrived || 0) + (row.rto || 0)), whole: (row) => (row.arrived || 0) + (row.rto || 0) };
const back = rate("back", "Returned", "returned", "arrived");
const swapped = rate("swapped", "Exchanged", "exchange", "arrived");
const cancelled = rate("cancelRate", "Cancelled", "cancelled", "orders");
const arrived = num("arrived", "Delivered");
const first = (row) => showMonth(row.k);
const text = (label, read = (row) => row.k, more) => ({ key: "k", label, text: true, read, ...more });
const visitColumns = (first) => [
  text(first), num("visits", "Visits", "number", { bar: true }), rate("cartRate", "Added to cart", "carted", "visits"), rate("checkoutRate", "Began checkout", "checkout", "visits"),
];
const saleColumns = (first) => [text(first), num("orders", "Orders", "number", { bar: true }), num("gross", "Order value", "money"), part("gross", "Share of sales"), { key: "aov", label: "Average order", kind: "fullMoney", read: (r) => (r.orders ? r.gross / r.orders : null) }];
const product = text("Product", (row) => row.name, { image: true, sub: (row) => row.code });
const channelName = (row) => CHANNEL_NAMES[row.k];
const own = (key, label, kind) => ({ key, label, kind, read: (row) => (row[key] === undefined ? 0 : row[key]) });

export const STOCK_STATES = {
  out: { label: "Sold out, still wanted", tone: "bad" },
  low: { label: "Runs out soon", tone: "look" },
  still: { label: "Not selling", tone: "look" },
  slow: { label: "Sells slowly", tone: "plain" },
  ok: { label: "Fine", tone: "good" },
  empty: { label: "Empty", tone: "plain" },
};

const MOVING = "Orders of the last two weeks are still on the way or can still be returned, so their delivery and return percentages will change.";

/**
 * Every analytics page: its question, its number boxes, and its tables.
 * `boxes` (or `groups` of them, with a heading) are names from analyticsGuide.js; the first one is drawn when the page opens.
 */
export const PAGES = {
  overview: {
    title: "Overview",
    question: "How is the shop doing?",
    boxes: ["gross", "netSales", "orders", "aov", "visits", "conversion", "repeatRate", "rtoRate"],
    tables: [
      { key: "channels", title: "Website and apps", wide: true, columns: [text("Where", channelName), own("visits", "Visits"), own("orders", "Orders"), { ...own("gross", "Order value", "money"), bar: true }, part("gross", "Share of sales"), own("aov", "Average order", "fullMoney"), own("conversion", "Conversion", "percent"), own("returnRate", "Returned", "percent")], sort: "gross" },
      { key: "products", title: "Best sellers", ofAll: true, columns: [product, num("units", "Sold"), num("gross", "Order value", "money", { bar: true }), part("gross", "Share of sales")], sort: "gross" },
      { key: "categories", title: "Categories", columns: [text("Category"), num("units", "Sold"), num("gross", "Order value", "money", { bar: true }), part("gross", "Share of sales")], sort: "gross" },
    ],
  },
  percentages: {
    title: "Percentages",
    question: "Every percentage on one page, against its usual range",
    list: true,
    note: MOVING,
    groups: [
      ["Visits to orders", ["conversion", "viewRate", "cartRate", "checkoutRate", "cartLeft", "checkoutLeft", "bounceRate", "signupRate", "signedInRate", "emptySearchRate"]],
      ["Customers", ["repeatRate", "repeatSalesRate", "again30Rate", "again60Rate", "again90Rate", "reviewRate"]],
      ["Returns and exchanges", ["returnRate", "returnValueRate", "orderReturnRate", "returnDoneRate", "returnOpenRate", "returnRefusedRate", "exchangeRate"]],
      ["Delivery", ["deliveredRate", "rtoRate", "cancelRate", "sentFastRate", "roadFastRate", "lostRate"]],
      ["Payments and refunds", ["payRate", "payFailRate", "payLeftRate", "codShare", "walletShare", "refundRate"]],
      ["Marketing", ["adShare", "couponRate", "discountRate"]],
      ["Stock, as it is now", ["sellThrough", "outRate", "lowRate", "stillRate", "stillValueRate"]],
    ],
    tables: [],
  },
  funnel: {
    title: "Sales funnel",
    question: "At which step do people leave?",
    boxes: ["conversion", "viewRate", "cartRate", "checkoutRate", "cartLeft", "checkoutLeft", "signupRate", "signedInRate"],
    funnel: true,
    tables: [
      { key: "channels", title: "Steps by website and app", wide: true, columns: [text("Where", channelName), own("visits", "Visits"), own("viewRate", "Saw a product", "percent"), own("cartRate", "Added to cart", "percent"), own("cartLeft", "Carts left behind", "percent"), own("conversion", "Conversion", "percent")], sort: "visits" },
      { key: "sources", title: "Steps by source", columns: visitColumns("Came from"), sort: "visits" },
      { key: "devices", title: "Steps by device", columns: visitColumns("Device"), sort: "visits" },
    ],
  },
  traffic: {
    title: "Traffic",
    question: "Who comes, from where, and what do they look at?",
    boxes: ["visits", "bounceRate", "pagesPerVisit", "visitMinutes", "signups", "installs", "searches", "emptySearchRate"],
    tables: [
      { key: "sources", title: "Where visits come from", columns: visitColumns("Came from"), sort: "visits" },
      { key: "searches", title: "What people search for", columns: [text("Words"), { key: "n", label: "Searches", kind: "number", bar: true, read: (r) => Math.max(r.n || 0, r.empty || 0) }, num("empty", "Found nothing"), { key: "emptyRate", label: "Share", kind: "percent", read: (r) => share(r.empty, Math.max(r.n || 0, r.empty || 0)), whole: (r) => Math.max(r.n || 0, r.empty || 0) }], sort: "n" },
      { key: "pages", title: "Pages people open", columns: [text("Page"), num("views", "Views", "number", { bar: true }), part("views")], sort: "views" },
      { key: "cities", title: "Cities", columns: visitColumns("City"), sort: "visits" },
      { key: "devices", title: "Devices", columns: visitColumns("Device"), sort: "visits" },
      { key: "campaigns", title: "Campaign links", columns: visitColumns("Campaign"), sort: "visits", empty: "No visit came through a link with a campaign name. Add utm_campaign to the links in your ads." },
      { key: "hours", title: "Visits by hour of the day", wide: true, hours: true, columns: [text("Hour", (r) => hourName(r.k)), num("visits", "Visits")], sort: "visits" },
    ],
  },
  products: {
    title: "Products",
    question: "What sells, and what is looked at but not bought?",
    boxes: ["units", "gross", "unitsPerOrder", "productViews", "cartAdds", "wishes", "reviews", "rating"],
    tables: [
      { key: "products", title: "All products", wide: true, search: true, columns: [
        product, text("Category", (r) => r.category, { key: "category" }), num("views", "Views"), turned("viewSale", "Views that sell", "views"), turned("cartSale", "Cart adds that sell", "carts"), num("units", "Sold"),
        num("gross", "Order value", "money", { bar: true }), part("gross", "Share of sales"), { key: "before", label: "Against before", kind: "change", read: (r) => (r.before > 0 ? (100 * ((r.gross || 0) - r.before)) / r.before : null) },
        back,
      ], sort: "gross" },
      { key: "categories", title: "Categories", wide: true, columns: [text("Category"), num("views", "Views"), num("units", "Sold"), num("gross", "Order value", "money", { bar: true }), part("gross", "Share of sales"), back, swapped], sort: "gross" },
      { key: "sizes", title: "Sizes", columns: [text("Size"), num("units", "Sold", "number", { bar: true }), part("units"), back, swapped], sort: "units" },
      { key: "colours", title: "Colours", columns: [text("Colour"), num("units", "Sold", "number", { bar: true }), part("units"), back, swapped], sort: "units" },
    ],
  },
  customers: {
    title: "Customers",
    question: "Do we win new buyers, and do they come back?",
    boxes: ["newOrders", "repeatOrders", "repeatRate", "repeatSalesRate", "newSales", "repeatSales", "newAov", "repeatAov"],
    tables: [
      { key: "comeback", title: "Do first-time buyers come back? By month of the first order, last 12 months", wide: true, columns: [
        text("Month", first, { text: true, sortBy: (r) => r.k }), num("newOrders", "First-time buyers", "number", { bar: true }),
        rate("again30", "Bought again in 30 days", "again30", "ripe30"), rate("again60", "In 60 days", "again60", "ripe60"), rate("again90", "In 90 days", "again90", "ripe90"),
      ], sort: "k" },
      { key: "returners", title: "Customers who return the most", wide: true, columns: [
        text("Customer", (r) => r.name || `…${r.k.slice(-6)}`), num("returned", "Items returned", "number", { bar: true }), num("value", "Value returned", "money"), arrived, back,
      ], sort: "returned", empty: "No customer returned anything in these days." },
      { key: "states", title: "States", columns: saleColumns("State"), sort: "orders" },
      { key: "cities", title: "Cities", columns: saleColumns("City"), sort: "orders" },
      { key: "hours", title: "Orders by hour of the day", wide: true, hours: true, columns: [text("Hour", (r) => hourName(r.k)), num("orders", "Orders")], sort: "orders" },
    ],
  },
  marketing: {
    title: "Marketing",
    question: "Do ads and coupons earn more than they cost?",
    boxes: ["adSpend", "roas", "adShare", "newCost", "couponOrders", "couponRate", "discount", "discountRate"],
    note: "Ad spend is for the whole shop. It is shown only with “Website and apps”.",
    tables: [
      { key: "ads", title: "Ad campaigns", wide: true, columns: [text("Campaign", (r) => r.name || r.k), text("Where", (r) => r.source, { key: "source" }), num("spend", "Spent", "money", { bar: true }), part("spend", "Share of spend")], sort: "spend", empty: "No ad spend for these days. It appears once the ad reports are imported." },
      { key: "coupons", title: "Coupons", wide: true, columns: [text("Code"), num("orders", "Orders", "number", { bar: true }), part("orders", "Share of coupon orders"), rate("fresh", "New buyers", "newOrders", "orders"), num("discount", "Discount", "money"), { key: "off", label: "Discount share", kind: "percent", read: (r) => share(r.discount, (r.gross || 0) + (r.discount || 0)) }, num("gross", "Order value", "money")], sort: "orders" },
      { key: "sources", title: "Where orders come from", wide: true, columns: [...saleColumns("Came from"), num("visits", "Visits"), { key: "turn", label: "Conversion", kind: "percent", read: (r) => (r.seen > r.visits ? null : share(r.seen, r.visits)), whole: (r) => r.visits || 0 }], sort: "orders" },
      { key: "campaigns", title: "Orders by campaign link", wide: true, columns: [...saleColumns("Campaign"), num("visits", "Visits"), { key: "turn", label: "Conversion", kind: "percent", read: (r) => (r.seen > r.visits ? null : share(r.seen, r.visits)), whole: (r) => r.visits || 0 }], sort: "orders", empty: "No order came through a link with a campaign name." },
    ],
  },
  payments: {
    title: "Payments",
    question: "Does the money arrive?",
    boxes: ["payRate", "payFailRate", "payLeftRate", "unpaidValue", "codShare", "walletShare", "refundRate", "refundDoneValue"],
    tables: [
      { key: "payments", title: "How people pay", wide: true, columns: [...saleColumns("Way to pay"), cancelled, rto, back], sort: "orders" },
      { key: "channels", title: "Website and apps", wide: true, columns: [text("Where", channelName), own("attempts", "Online tries"), own("paid", "Paid"), own("payRate", "Success", "percent"), own("payFailRate", "Failed", "percent"), own("payLeftRate", "Left while paying", "percent"), own("codShare", "Cash on delivery", "percent")], sort: "attempts" },
    ],
  },
  delivery: {
    title: "Delivery and returns",
    question: "Do orders arrive on time, and do they stay sold?",
    note: MOVING,
    groups: [
      ["Delivery", ["deliveredRate", "rtoRate", "cancelRate", "lostRate", "packDays", "sentFastRate", "roadDays", "roadFastRate"]],
      ["Returns and exchanges", ["returnRate", "returnValueRate", "orderReturnRate", "exchangeRate", "returnDoneRate", "returnOpenRate", "returnsAsked", "returnRefusedRate"]],
    ],
    tables: [
      { key: "reasons", title: "Why people return", columns: [text("Reason"), num("n", "Requests", "number", { bar: true }), part("n", "Share of returns")], sort: "n" },
      { key: "sizes", title: "Returns by size", columns: [text("Size"), arrived, back, swapped], sort: "arrived" },
      { key: "colours", title: "Returns by colour", columns: [text("Colour"), arrived, back, swapped], sort: "arrived" },
      { key: "categories", title: "Returns by category", columns: [text("Category"), arrived, back, swapped], sort: "arrived" },
      { key: "products", title: "Products that come back", wide: true, only: (r) => r.returned || r.exchange || r.rto, columns: [product, arrived, num("returned", "Items returned"), back, num("exchange", "Items exchanged"), swapped, rto], sort: "returned", empty: "No product came back in these days." },
      { key: "payments", title: "By way to pay", wide: true, columns: [text("Way to pay"), num("orders", "Orders"), cancelled, arrived, rto, back, swapped], sort: "orders" },
      { key: "couriers", title: "By courier", wide: true, columns: [text("Courier"), num("items", "Sent", "number", { bar: true }), arrived, { key: "days", label: "Days on the road", kind: "decimal", read: (r) => (r.roadN ? r.roadHours / r.roadN / 24 : null) }, rto, back, swapped], sort: "items" },
      { key: "cities", title: "By city", wide: true, columns: [text("City"), num("orders", "Orders", "number", { bar: true }), cancelled, arrived, rto, back, swapped], sort: "orders" },
    ],
  },
  stock: {
    title: "Stock",
    question: "What should we refill, and what stands still?",
    boxes: ["out", "low", "still", "stillValue", "stockUnits", "stockValue", "sellThrough", "cover"],
    note: "Stock is as it is now. How fast it sells comes from the chosen days.",
    noTrend: true,
    tables: [
      { key: "products", title: "Products", wide: true, search: true, states: true, columns: [
        product, text("What to know", (r) => STOCK_STATES[r.state].label, { key: "state", state: true }), num("stock", "In stock"), num("units", "Sold"), num("views", "Views"),
        { key: "cover", label: "Lasts", kind: "days0", read: (r) => r.cover }, num("value", "Stock value", "money"),
      ] },
    ],
  },
};

for (const page of Object.values(PAGES)) page.boxes ||= page.groups.flatMap(([, metrics]) => metrics);
/** Stock is a picture of now: it has no "before" and no line over time. */
export const NOW_ONLY = ["sellThrough", "outRate", "lowRate", "stillRate", "stillValueRate"];

export const showCell = (column, value) => {
  if (column.kind === "days0") return value === null || value === undefined ? "—" : value > 999 ? "over 2 years" : `${show(value)} days`;
  return show(value, column.kind);
};
