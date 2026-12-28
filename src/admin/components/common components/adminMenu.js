import {
  Activity, BookOpen, Boxes, Clapperboard, Coins, FolderTree, Headphones, History, LayoutDashboard,
  LayoutTemplate, Megaphone, Palette, Percent, RotateCcw, ScrollText, Shirt, ShoppingCart, Truck,
  UserCog, UserPlus, Users, Wallet,
} from "lucide-react";

/**
 * The admin menu: headings, then modules, then the pages of a module as tabs.
 * Who sees a tab comes from config/adminPanelModuleMap.js, the same rules that guard the pages;
 * a module shows when at least one of its tabs does.
 * `name` is the page's full name where the tab label alone is unclear (search, favourites).
 * `also` lists other addresses that belong to the tab, so it stays highlighted there.
 * `section` picks the colour (see [data-section] in index.css).
 */
export const ADMIN_MENU = [
  {
    title: "Daily work",
    modules: [
      {
        id: "dashboard",
        title: "Dashboard",
        icon: LayoutDashboard,
        section: "overview",
        tabs: [
          { to: "dashboard", label: "Dashboard" },
        ],
      },
      {
        id: "analytics",
        title: "Analytics",
        icon: Activity,
        section: "overview",
        tabs: [
          { to: "analytics/overview", label: "Overview", name: "Analytics overview", also: ["coupon-analytics"], keywords: "sales numbers report revenue" },
          { to: "analytics/percentages", label: "Percentages", name: "All percentages", keywords: "rate percent return conversion usual" },
          { to: "analytics/funnel", label: "Sales funnel", keywords: "conversion cart checkout drop" },
          { to: "analytics/traffic", label: "Traffic", keywords: "visits visitors source search bounce" },
          { to: "analytics/products", label: "Products", name: "Product analytics", keywords: "best sellers size colour" },
          { to: "analytics/customers", label: "Customers", name: "Customer analytics", keywords: "new repeat city state" },
          { to: "analytics/marketing", label: "Marketing", name: "Marketing analytics", keywords: "ads roas coupon campaign" },
          { to: "analytics/payments", label: "Payments", name: "Payment analytics", keywords: "cod online success failed" },
          { to: "analytics/delivery", label: "Delivery and returns", name: "Delivery analytics", keywords: "rto courier return exchange cancel" },
          { to: "analytics/stock", label: "Stock", name: "Stock analytics", keywords: "sold out refill dead stock" },
          { to: "analytics/events", label: "Event log", keywords: "events tracking raw" },
        ],
      },
      {
        id: "orders",
        title: "Orders",
        icon: ShoppingCart,
        section: "orders",
        tabs: [
          { to: "orders", label: "All orders", name: "Orders", keywords: "manufacturing label manifest" },
          { to: "orders/stale", label: "Stale", name: "Stale orders", keywords: "late delayed" },
          { to: "order-agents", label: "Order agents" },
        ],
      },
      {
        id: "returns",
        title: "Returns and refunds",
        icon: RotateCcw,
        section: "returns",
        tabs: [
          { to: "return-orders", label: "Returns", keywords: "return orders pickup" },
          { to: "exchange-orders", label: "Exchanges", keywords: "exchange orders" },
          { to: "orders/refunds", label: "Refunds", keywords: "approve wallet money" },
          { to: "exchange", label: "Exchange policy" },
          { to: "cancellation", label: "Cancellation policy" },
        ],
      },
      {
        id: "support",
        title: "Support",
        icon: Headphones,
        section: "support",
        tabs: [
          { to: "support-tickets", label: "Tickets", name: "Support tickets", keywords: "support chat" },
          { to: "orders/support", label: "Support room", keywords: "find order customer" },
          { to: "contact-us", label: "Contact requests" },
          { to: "feedback", label: "Feedback", keywords: "suggestions" },
          { to: "support-tickets/metrics", label: "Metrics", name: "Support metrics", keywords: "support metrics report" },
          { to: "support-agents", label: "Agents", name: "Support agents", keywords: "support agents team" },
          { to: "support-tickets/settings", label: "Settings", name: "Support settings", keywords: "ai hours" },
        ],
      },
    ],
  },
  {
    title: "Catalogue",
    modules: [
      {
        id: "products",
        title: "Products",
        icon: Shirt,
        section: "products",
        tabs: [
          { to: "items", label: "Items", also: ["inventory/items"], keywords: "products catalog sku" },
          { to: "gift-items", label: "Gift items", keywords: "addon add-on" },
          { to: "reviews", label: "Reviews", keywords: "rating" },
        ],
      },
      {
        id: "setup",
        title: "Catalogue setup",
        icon: FolderTree,
        section: "products",
        tabs: [
          { to: "inventory/categories", label: "Categories" },
          { to: "subcategoriess", label: "Subcategories", also: ["inventory/subcategories"] },
          { to: "brands", label: "Brands" },
          { to: "features", label: "Features" },
          { to: "filters", label: "Filters" },
          { to: "inventory-codes", label: "Inventory codes", keywords: "sku formula" },
        ],
      },
      {
        id: "stock",
        title: "Stock",
        icon: Boxes,
        section: "stock",
        tabs: [
          { to: "inventory/central", label: "Central stock", keywords: "inventory" },
          { to: "stocks", label: "Warehouse stock", also: ["inventory/stock-management"], keywords: "stock management inventory" },
          { to: "warehouse", label: "Warehouses" },
        ],
      },
      {
        id: "delivery",
        title: "Delivery",
        icon: Truck,
        section: "stock",
        tabs: [
          { to: "delivery", label: "Options", name: "Delivery options", keywords: "shipping 90 min one day" },
          { to: "pincode", label: "Pincodes", keywords: "serviceable area" },
          { to: "driver", label: "Delivery agents", keywords: "driver rider" },
          { to: "cart-charges", label: "Cart charges", keywords: "gst packing cod fee" },
        ],
      },
    ],
  },
  {
    title: "Sales",
    modules: [
      {
        id: "customers",
        title: "Customers",
        icon: Users,
        section: "customers",
        tabs: [
          { to: "users/real", label: "Customers", also: ["users", "active-users"], keywords: "users real phone birthday" },
          { to: "users/fake", label: "Fake users" },
        ],
      },
      {
        id: "wallets",
        title: "Wallets and rewards",
        icon: Wallet,
        section: "money",
        tabs: [
          { to: "money-features", label: "Overview", name: "Money overview", keywords: "money features" },
          { to: "money-features/cash-wallet", label: "Cash wallet", also: ["money-features/wallet"] },
          { to: "money-features/points-wallet", label: "Points wallet", also: ["money-features/redeem-coins"], keywords: "coins" },
          { to: "money-features/changes", label: "Balance changes", keywords: "wallet approve adjust approval" },
          { to: "wallet", label: "Reward rules", also: ["rewards"], keywords: "rewards points" },
          { to: "gift", label: "Gift cards", also: ["money-features/gift", "money-features/gift-card", "money-features/giftcard"], keywords: "offers" },
          { to: "money-features/refer-earn", label: "Refer and earn", also: ["referral", "money-features/refer"], keywords: "referrals offers" },
        ],
      },
      {
        id: "offers",
        title: "Coupons",
        icon: Percent,
        section: "marketing",
        tabs: [{ to: "coupons", label: "Coupons", keywords: "discount offers" }],
      },
      {
        id: "website",
        title: "Website",
        icon: LayoutTemplate,
        section: "marketing",
        tabs: [
          { to: "splash", label: "Homepage banners", also: ["banner-form"], keywords: "home banners splash" },
          { to: "banners", label: "Featured banners", keywords: "banner" },
          { to: "section", label: "Sections", name: "Homepage sections", also: ["sections"] },
          { to: "app-popup", label: "App popups" },
          { to: "marque", label: "Marquee", name: "Marquee text", keywords: "marque ticker heading" },
        ],
      },
      {
        id: "content",
        title: "Content",
        icon: BookOpen,
        section: "marketing",
        tabs: [
          { to: "blog", label: "Blog", keywords: "story article" },
          { to: "blog/categories", label: "Blog categories" },
          { to: "news", label: "News", name: "News and press", keywords: "media coverage" },
          { to: "faq", label: "FAQ", keywords: "question help" },
          { to: "usp", label: "USP policies", keywords: "us policy" },
        ],
      },
      {
        id: "campaigns",
        title: "Campaigns",
        icon: Megaphone,
        section: "messages",
        tabs: [
          { to: "notifications/broadcast", label: "Broadcast", keywords: "send all users" },
          { to: "notifications/segments", label: "Segments" },
          { to: "notifications/whatsapp-templates", label: "WhatsApp templates" },
          { to: "notifications/email-templates", label: "Email templates" },
          { to: "notifications/templates", label: "In-app templates" },
          { to: "notifications/test", label: "Send a test" },
        ],
      },
      {
        id: "messages",
        title: "Message history",
        icon: History,
        section: "messages",
        tabs: [
          { to: "notifications", label: "Inbox", name: "Notification inbox", keywords: "all notifications" },
          { to: "notifications/sent", label: "Sent", name: "Sent notifications", keywords: "all send notifications" },
          { to: "notifications/history", label: "Delivery history" },
          { to: "notifications/whatsapp-messages", label: "WhatsApp log" },
        ],
      },
    ],
  },
  {
    title: "Partners",
    modules: [
      {
        id: "designers",
        title: "Designers",
        icon: Palette,
        section: "designers",
        tabs: [
          { to: "designer", label: "Designers", keywords: "management" },
          { to: "designer/inventory", label: "Inventory", name: "Designer inventory" },
        ],
      },
      {
        id: "influencers",
        title: "Influencers",
        icon: UserPlus,
        section: "designers",
        tabs: [
          { to: "influencer", label: "Influencers" },
          { to: "influencer/coupons", label: "Coupons", name: "Influencer coupons" },
        ],
      },
      {
        id: "earnings",
        title: "Earnings",
        icon: Coins,
        section: "earnings",
        tabs: [
          { to: "earnings", label: "Overview", name: "Earnings overview" },
          { to: "earnings/policy", label: "Policy", name: "Earnings policy" },
          { to: "earnings/commissions", label: "Commissions" },
          { to: "earnings/payouts", label: "Payouts" },
          { to: "earnings/attribution", label: "Attribution" },
        ],
      },
      {
        id: "community",
        title: "Community",
        icon: Clapperboard,
        section: "community",
        tabs: [
          { to: "community", label: "Overview", name: "Community overview" },
          { to: "community/content", label: "Posts and reels" },
          { to: "community/reports", label: "Reports", name: "Community reports" },
          { to: "community/users", label: "Users", name: "Community users" },
          { to: "community/orders", label: "Orders", name: "Community orders" },
          { to: "community/projects", label: "Projects" },
          { to: "community/project-categories", label: "Project categories" },
          { to: "community/designers", label: "Designers", name: "Community designers" },
          { to: "community/sources", label: "Sources" },
          { to: "community/keywords", label: "Keywords" },
          { to: "community/audit-log", label: "Audit log", name: "Community audit log" },
        ],
      },
    ],
  },
  {
    title: "Control",
    modules: [
      {
        id: "staff",
        title: "Staff",
        icon: UserCog,
        section: "staff",
        tabs: [
          { to: "subadmin", label: "Sub-admins", keywords: "staff team" },
          { to: "subadmin/module-access", label: "Module access", keywords: "permissions rights" },
        ],
      },
      {
        id: "logs",
        title: "Logs",
        icon: ScrollText,
        section: "staff",
        tabs: [
          { to: "audit-logs", label: "Audit logs" },
          { to: "data-archive", label: "Data archive" },
        ],
      },
    ],
  },
];

/** The menu with only the tabs `isAllowed(tab)` accepts; empty modules and headings drop out. */
export function visibleMenu(isAllowed) {
  return ADMIN_MENU
    .map((heading) => ({
      ...heading,
      modules: heading.modules
        .map((module) => ({ ...module, tabs: module.tabs.filter(isAllowed) }))
        .filter((module) => module.tabs.length),
    }))
    .filter((heading) => heading.modules.length);
}

export const tabName = (tab) => tab.name || tab.label;

/** Pages whose name, module or keywords contain every word typed; closest names first. */
export function searchMenu(menu, query) {
  const typed = query.trim().toLowerCase();
  const words = typed.split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const rank = (hit) => {
    const name = tabName(hit.tab).toLowerCase();
    if (name === typed) return 0;
    if (name.startsWith(typed)) return 1;
    return name.includes(typed) ? 2 : 3;
  };
  return menu
    .flatMap((heading) => heading.modules.flatMap((module) => module.tabs.map((tab) => ({ module, tab }))))
    .filter(({ module, tab }) => {
      const haystack = `${tabName(tab)} ${module.title} ${tab.keywords || ""}`.toLowerCase();
      return words.every((word) => haystack.includes(word));
    })
    .sort((a, b) => rank(a) - rank(b));
}

/** The module and tab a panel path belongs to: the longest address that matches wins. */
export function findActive(menu, relPath) {
  let best = null;
  let bestLength = 0;
  for (const heading of menu) {
    for (const module of heading.modules) {
      for (const tab of module.tabs) {
        for (const address of [tab.to, ...(tab.also || [])]) {
          const matches = relPath === address || relPath.startsWith(`${address}/`);
          if (matches && address.length > bestLength) {
            best = { module, tab };
            bestLength = address.length;
          }
        }
      }
    }
  }
  return best;
}
