import { useMemo, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SidebarTooltip from "./SidebarTooltip";
import {
  Activity,
  LayoutDashboard,
  Bell,
  FileText,
  BookOpen,
  Mail,
  Headphones,
  Megaphone,
  Package,
  Tags,
  ShoppingCart,
  Receipt,
  ChevronDown,
  ChevronRight,
  Gift,
  Building2,
  Users,
  HandCoins,
  Wallet,
  Coins,
  Truck,
  Palette,
  UsersRound,
  IndianRupee,
  Hash,
  Clapperboard,
  FolderKanban,
  Flag,
  Newspaper,
  ShoppingBag,
  ScrollText,
  Library,
  BarChart3,
  Settings2,
} from "lucide-react";
import { GrDeliver } from "react-icons/gr";

const ICON = 16;

function matchesQuery(label, keywords, query) {
  if (!query) return true;
  const q = query.toLowerCase();
  if (label.toLowerCase().includes(q)) return true;
  return (keywords || []).some((k) => k.toLowerCase().includes(q));
}

export default function SidebarMainNav({
  ap,
  location,
  canUse,
  isActive,
  searchQuery,
  isNotificationSectionActive,
  isAnalyticsSectionActive,
  isAnalyticsOpen,
  setIsAnalyticsOpen,
  isBlogSectionActive,
  isBlogOpen,
  setIsBlogOpen,
  isCouponOpen,
  setIsCouponOpen,
  isInventoryOpen,
  setIsInventoryOpen,
  isNotificationOpen,
  setIsNotificationOpen,
  isTemplatesOpen,
  setIsTemplatesOpen,
  isPolicyOpen,
  setIsPolicyOpen,
  isUsersOpen,
  setIsUsersOpen,
  isUsersSectionActive,
  isMoneyFeaturesOpen,
  setIsMoneyFeaturesOpen,
  isMoneyFeaturesSectionActive,
  isCommunityOpen,
  setIsCommunityOpen,
  isCommunitySectionActive,
  showCommunity,
  isEarningsOpen,
  setIsEarningsOpen,
  isEarningsSectionActive,
  showEarnings,
  isOrdersOpen,
  setIsOrdersOpen,
  isOrdersSectionActive,
  showMoneyFeatures,
  isFullAdminUser,
  compact = false,
  lightMode = false,
}) {
  const showChildren = !compact;
  const [isInfluencerOpen, setIsInfluencerOpen] = useState(false);
  const [isDesignerOpen, setIsDesignerOpen] = useState(false);

  const isInfluencerSectionActive = () =>
    location.pathname.startsWith(ap("influencer"));
  const isDesignerSectionActive = () =>
    location.pathname.startsWith(ap("designer"));

  const linkClass = (active) => {
    if (lightMode) {
      return `flex items-center px-3 py-2 text-xs font-medium rounded-xl transition-colors duration-150 group ${
        active
          ? "bg-brand-50 text-brand-700"
          : "text-stone-600 hover:bg-canvas-muted hover:text-stone-900"
      } ${compact ? "justify-center" : "gap-2"}`;
    }
    return `flex items-center px-3 py-2 text-xs font-medium rounded-md transition-colors duration-150 group ${
      active
        ? "bg-white/10 text-white"
        : "text-stone-300 hover:bg-white/10 hover:text-white"
    } ${compact ? "justify-center" : "gap-2"}`;
  };

  const groupBtnClass = (active) => {
    if (lightMode) {
      return `w-full flex items-center px-3 py-2 text-xs font-medium rounded-xl transition-colors duration-150 group ${
        active
          ? "bg-brand-50 text-brand-700"
          : "text-stone-600 hover:bg-canvas-muted hover:text-stone-900"
      } ${compact ? "justify-center" : "justify-between"}`;
    }
    return `w-full flex items-center px-3 py-2 text-xs font-medium rounded-md transition-colors duration-150 group ${
      active
        ? "bg-white/10 text-white"
        : "text-stone-300 hover:bg-white/10 hover:text-white"
    } ${compact ? "justify-center" : "justify-between"}`;
  };

  const subLinkClass = (active) => {
    if (lightMode) {
      return `block px-3 py-1.5 text-[11px] font-medium rounded-lg transition-colors ${
        active
          ? "bg-brand-50 text-brand-700"
          : "text-stone-500 hover:bg-canvas-muted hover:text-stone-900"
      }`;
    }
    return `block px-3 py-1.5 text-[11px] font-medium rounded-md transition-colors ${
      active
        ? "bg-white/10 text-white"
        : "text-stone-400 hover:bg-white/10 hover:text-white"
    }`;
  };

  const iconClass = lightMode
    ? "text-stone-400 group-hover:text-stone-700 shrink-0"
    : "text-stone-400 group-hover:text-white shrink-0";

  const chevronClass = lightMode ? "text-stone-400 shrink-0" : "text-stone-400 shrink-0";

  const entries = useMemo(() => {
    const list = [];

    const push = (label, keywords, visible, node) => {
      if (visible) list.push({ label, keywords: keywords || [], node });
    };

    push(
      "Faq",
      ["faq", "question", "help"],
      canUse(["faq"]),
      <Link
        key="faq"
        to={ap("faq")}
        className={linkClass(isActive(ap("faq")))}
      >
        <FileText size={ICON} className={iconClass} />
        <span className="truncate">Faq</span>
      </Link>,
    );

    push(
      "Blog",
      ["blog", "story", "fashion", "article", "category", "categories"],
      canUse(["blog"]),
      <div key="blog">
        <button
          type="button"
          onClick={() => setIsBlogOpen(!isBlogOpen)}
          className={groupBtnClass(isBlogSectionActive())}
        >
          <div className={`flex items-center min-w-0 ${compact ? "" : "gap-2"}`}>
            <BookOpen size={ICON} className={iconClass} />
            <span className="truncate">{compact ? "" : "Blog"}</span>
          </div>
          {!compact && (isBlogOpen ? (
            <ChevronDown size={14} className={chevronClass} />
          ) : (
            <ChevronRight size={14} className={chevronClass} />
          ))}
        </button>
        <div
          className={`overflow-hidden transition-all duration-300 ${
            showChildren && isBlogOpen ? "max-h-40 opacity-100 mt-0.5" : "max-h-0 opacity-0"
          }`}
        >
          <div className="pl-7 pr-2 py-1 space-y-0.5">
            <Link
              to={ap("blog")}
              className={subLinkClass(
                location.pathname === ap("blog") ||
                  location.pathname.includes("/blog/detail/") ||
                  location.pathname.includes("/blog/create") ||
                  location.pathname.includes("/blog/edit/")
              )}
            >
              All blogs
            </Link>
            <Link
              to={ap("blog/categories")}
              className={subLinkClass(isActive(ap("blog/categories")))}
            >
              Blog categories
            </Link>
          </div>
        </div>
      </div>,
    );

    push(
      "Gift cards",
      ["gift", "card", "cards"],
      canUse(["gift-card"]),
      <Link
        key="gift"
        to={ap("gift")}
        className={linkClass(
          location.pathname === ap("gift") ||
            location.pathname.startsWith(`${ap("gift")}/`),
        )}
      >
        <Gift size={ICON} className={iconClass} />
        <span className="truncate">Gift cards</span>
      </Link>,
    );

    push(
      "Gift Items",
      ["gift", "items", "addon", "add-on"],
      canUse(["gift-items"]),
      <Link
        key="gift-items"
        to={ap("gift-items")}
        className={linkClass(location.pathname.startsWith(ap("gift-items")))}
      >
        <Gift size={ICON} className={iconClass} />
        <span className="truncate">Gift Items</span>
      </Link>,
    );

    push(
      "Marque Text",
      ["marque", "text", "ticker"],
      canUse(["marque-headings"]),
      <Link
        key="marque"
        to={ap("marque")}
        className={linkClass(location.pathname.startsWith(ap("marque")))}
      >
        <Megaphone size={ICON} className={iconClass} />
        <span className="truncate">Marque Text</span>
      </Link>,
    );

    push(
      "News & Press",
      ["news", "press", "media", "coverage", "article"],
      canUse(["news"]),
      <Link
        key="news"
        to={ap("news")}
        className={linkClass(location.pathname.startsWith(ap("news")))}
      >
        <Newspaper size={ICON} className={iconClass} />
        <span className="truncate">News & Press</span>
      </Link>,
    );

    push(
      "Analytics",
      ["analytics", "workspace", "events", "coupon"],
      canUse(["analytics"]) || canUse(["coupons"]),
      <div key="analytics">
        <button
          type="button"
          onClick={() => setIsAnalyticsOpen(!isAnalyticsOpen)}
          className={groupBtnClass(isAnalyticsSectionActive())}
        >
          <div className={`flex items-center min-w-0 ${compact ? "" : "gap-2"}`}>
            <Activity size={ICON} className={iconClass} />
            <span className="truncate">{compact ? "" : "Analytics"}</span>
          </div>
          {!compact && (isAnalyticsOpen ? (
            <ChevronDown size={14} className={chevronClass} />
          ) : (
            <ChevronRight size={14} className={chevronClass} />
          ))}
        </button>
        <div
          className={`overflow-hidden transition-all duration-300 ${
            showChildren && isAnalyticsOpen ? "max-h-32 opacity-100 mt-0.5" : "max-h-0 opacity-0"
          }`}
        >
          <div className="pl-7 pr-2 py-1 space-y-0.5">
            <Link
              to={ap("analytics/events")}
              className={subLinkClass(
                isActive(ap("analytics/events")) ||
                  isActive(ap("coupon-analytics")),
              )}
            >
              Analytics Workspace
            </Link>
          </div>
        </div>
      </div>,
    );

    push(
      "App Popups",
      ["popup", "app"],
      canUse(["app-popup"]),
      <Link
        key="app-popup"
        to={ap("app-popup")}
        className={linkClass(isActive(ap("app-popup")))}
      >
        <Megaphone size={ICON} className={iconClass} />
        <span className="truncate">App Popups</span>
      </Link>,
    );

    push(
      "Banner",
      ["banner", "splash"],
      canUse(["banner"]),
      <Link
        key="banners"
        to={ap("banners")}
        className={linkClass(isActive(ap("banners")))}
      >
        <FileText size={ICON} className={iconClass} />
        <span className="truncate">Banner</span>
      </Link>,
    );

    push(
      "Brands",
      ["brand"],
      canUse(["brands"]),
      <Link
        key="brands"
        to={ap("brands")}
        className={linkClass(isActive(ap("brands")))}
      >
        <FileText size={ICON} className={iconClass} />
        <span className="truncate">Brands</span>
      </Link>,
    );

    push(
      "Cart Charges",
      ["cart", "charges"],
      canUse(["cart-charges"]),
      <Link
        key="cart-charges"
        to={ap("cart-charges")}
        className={linkClass(isActive(ap("cart-charges")))}
      >
        <Receipt size={ICON} className={iconClass} />
        <span className="truncate">Cart Charges</span>
      </Link>,
    );

    push(
      "Contact Requests",
      ["contact"],
      canUse(["contact-us"]),
      <Link
        key="contact"
        to={ap("contact-us")}
        className={linkClass(isActive(ap("contact-us")))}
      >
        <Mail size={ICON} className={iconClass} />
        <span className="truncate">Contact Requests</span>
      </Link>,
    );

    push(
      "Support Tickets",
      ["support", "ticket", "chat"],
      canUse(["support-tickets"]),
      <Link
        key="support-tickets"
        to={ap("support-tickets")}
        className={linkClass(
          isActive(ap("support-tickets")) ||
            (location.pathname.startsWith(`${ap("support-tickets")}/`) &&
              !location.pathname.startsWith(ap("support-tickets/settings")) &&
              !location.pathname.startsWith(ap("support-tickets/metrics"))),
        )}
      >
        <Headphones size={ICON} className={iconClass} />
        <span className="truncate">Support Tickets</span>
      </Link>,
    );

    push(
      "Support Metrics",
      ["support", "metrics", "dashboard", "sla", "csat"],
      canUse(["support-tickets"]),
      <Link
        key="support-metrics"
        to={ap("support-tickets/metrics")}
        className={linkClass(isActive(ap("support-tickets/metrics")))}
      >
        <BarChart3 size={ICON} className={iconClass} />
        <span className="truncate">Support Metrics</span>
      </Link>,
    );

    push(
      "Support Settings",
      ["support", "settings", "ai", "refund limits", "quick replies"],
      canUse(["support-tickets"]),
      <Link
        key="support-settings"
        to={ap("support-tickets/settings")}
        className={linkClass(isActive(ap("support-tickets/settings")))}
      >
        <Settings2 size={ICON} className={iconClass} />
        <span className="truncate">Support Settings</span>
      </Link>,
    );

    push(
      "Coupons",
      ["coupon", "list"],
      canUse(["coupons"]),
      <div key="coupons">
        <button
          type="button"
          onClick={() => setIsCouponOpen(!isCouponOpen)}
          className={groupBtnClass(false)}
        >
          <div className={`flex items-center min-w-0 ${compact ? "" : "gap-2"}`}>
            <Tags size={ICON} className={iconClass} />
            <span className="truncate">{compact ? "" : "Coupons"}</span>
          </div>
          {!compact && (isCouponOpen ? (
            <ChevronDown size={14} className={chevronClass} />
          ) : (
            <ChevronRight size={14} className={chevronClass} />
          ))}
        </button>
        <div
          className={`overflow-hidden transition-all duration-300 ${
            showChildren && isCouponOpen ? "max-h-32 opacity-100 mt-0.5" : "max-h-0 opacity-0"
          }`}
        >
          <div className="pl-7 pr-2 py-1">
            <Link to={ap("coupons")} className={subLinkClass(false)}>
              Coupon List
            </Link>
          </div>
        </div>
      </div>,
    );

    push(
      "Dashboard",
      ["dashboard", "home"],
      canUse(["dashboard"]),
      <Link
        key="dashboard"
        to={ap("dashboard")}
        className={linkClass(isActive(ap("dashboard")))}
      >
        <LayoutDashboard size={ICON} className={iconClass} />
        <span className="truncate">Dashboard</span>
      </Link>,
    );

    push(
      "Delivery",
      ["delivery", "ship"],
      canUse(["delivery"]),
      <Link
        key="delivery"
        to={ap("delivery")}
        className={linkClass(isActive(ap("delivery")))}
      >
        <GrDeliver size={ICON} className={iconClass} />
        <span className="truncate">Delivery</span>
      </Link>,
    );

    // Duplicate top-level "Exchange Orders" removed — use Orders → Exchange orders

    push(
      "Designer",
      ["designer", "inventory"],
      canUse(["designer"]),
      <div key="designer">
        <button
          type="button"
          onClick={() => setIsDesignerOpen(!isDesignerOpen)}
          className={groupBtnClass(isDesignerSectionActive())}
        >
          <div className={`flex items-center min-w-0 ${compact ? "" : "gap-2"}`}>
            <Palette size={ICON} className={iconClass} />
            <span className="truncate">{compact ? "" : "Designer"}</span>
          </div>
          {!compact && (isDesignerOpen ? (
            <ChevronDown size={14} className={chevronClass} />
          ) : (
            <ChevronRight size={14} className={chevronClass} />
          ))}
        </button>
        <div
          className={`overflow-hidden transition-all duration-300 ${
            showChildren && isDesignerOpen ? "max-h-40 opacity-100 mt-0.5" : "max-h-0 opacity-0"
          }`}
        >
          <div className="pl-7 pr-2 py-1 space-y-0.5">
            <Link to={ap("designer")} className={subLinkClass(isActive(ap("designer")))}>
              Management
            </Link>
            <Link
              to={ap("designer/inventory")}
              className={subLinkClass(isActive(ap("designer/inventory")))}
            >
              Inventory
            </Link>
          </div>
        </div>
      </div>,
    );

    push(
      "Driver",
      ["driver", "delivery agent"],
      canUse(["delivery-agent"]),
      <Link
        key="driver"
        to={ap("driver")}
        className={linkClass(isActive(ap("driver")))}
      >
        <Truck size={ICON} className={iconClass} />
        <span className="truncate">Driver</span>
      </Link>,
    );

    push(
      "Features",
      ["feature"],
      canUse(["features"]),
      <Link
        key="features"
        to={ap("features")}
        className={linkClass(isActive(ap("features")))}
      >
        <Package size={ICON} className={iconClass} />
        <span className="truncate">Features</span>
      </Link>,
    );

    push(
      "Filters",
      ["filter"],
      canUse(["filters"]),
      <Link
        key="filters"
        to={ap("filters")}
        className={linkClass(isActive(ap("filters")))}
      >
        <Package size={ICON} className={iconClass} />
        <span className="truncate">Filters</span>
      </Link>,
    );

    push(
      "Feedback",
      ["feedback", "suggestion"],
      canUse(["suggestions"]),
      <Link
        key="feedback"
        to={ap("feedback")}
        className={linkClass(isActive(ap("feedback")))}
      >
        <Mail size={ICON} className={iconClass} />
        <span className="truncate">Feedback</span>
      </Link>,
    );

    push(
      "Home banners",
      ["home", "banner", "splash"],
      canUse(["banner"]),
      <Link
        key="splash"
        to={ap("splash")}
        className={linkClass(isActive(ap("splash")))}
      >
        <Package size={ICON} className={iconClass} />
        <span className="truncate">Home banners</span>
      </Link>,
    );

    push(
      "Influencer",
      ["influencer", "coupon"],
      canUse(["influencer", "coupons"]),
      <div key="influencer">
        <button
          type="button"
          onClick={() => setIsInfluencerOpen(!isInfluencerOpen)}
          className={groupBtnClass(isInfluencerSectionActive())}
        >
          <div className={`flex items-center min-w-0 ${compact ? "" : "gap-2"}`}>
            <Users size={ICON} className={iconClass} />
            <span className="truncate">{compact ? "" : "Influencer"}</span>
          </div>
          {!compact && (isInfluencerOpen ? (
            <ChevronDown size={14} className={chevronClass} />
          ) : (
            <ChevronRight size={14} className={chevronClass} />
          ))}
        </button>
        <div
          className={`overflow-hidden transition-all duration-300 ${
            showChildren && isInfluencerOpen ? "max-h-40 opacity-100 mt-0.5" : "max-h-0 opacity-0"
          }`}
        >
          <div className="pl-7 pr-2 py-1 space-y-0.5">
            <Link to={ap("influencer")} className={subLinkClass(isActive(ap("influencer")))}>
              Influencer List
            </Link>
            <Link
              to={ap("influencer/coupons")}
              className={subLinkClass(isActive(ap("influencer/coupons")))}
            >
              Influencer Coupons
            </Link>
          </div>
        </div>
      </div>,
    );

    const inventoryLinks = [
      {
        label: "Categories",
        to: ap("inventory/categories"),
        active: location.pathname.includes(ap("inventory/categories")),
        keywords: ["category"],
        visible: canUse(["categories"]),
      },
      isFullAdminUser && {
        label: "Central Stock management",
        to: ap("inventory/central"),
        active: location.pathname.includes(ap("inventory/central")),
        keywords: ["central", "stock"],
        visible: true,
      },
      {
        label: "Inventory codes",
        to: ap("inventory-codes"),
        active: location.pathname.includes(ap("inventory-codes")),
        keywords: ["code"],
        visible: canUse(["inventory-codes"]),
      },
      {
        label: "Items",
        to: ap("items"),
        active: location.pathname.includes(ap("items")),
        keywords: ["item", "product"],
        visible: canUse(["items"]),
      },
      isFullAdminUser && {
        label: "Stock management",
        to: ap("stocks"),
        active: location.pathname.includes(ap("stocks")),
        keywords: ["stock"],
        visible: true,
      },
      {
        label: "SubCategories",
        to: ap("subcategoriess"),
        active: location.pathname.includes(ap("subcategoriess")),
        keywords: ["subcategory"],
        visible: canUse(["subcategories"]),
      },
    ]
      .filter(Boolean)
      .filter((item) => item.visible)
      .sort((a, b) => a.label.localeCompare(b.label));

    push(
      "Inventory",
      ["inventory", "stock", "category", "items", ...inventoryLinks.map((l) => l.label)],
      canUse(["categories", "subcategories", "items", "warehouse", "inventory-codes"]),
      <div key="inventory">
        <button
          type="button"
          onClick={() => setIsInventoryOpen(!isInventoryOpen)}
          className={groupBtnClass(isInventoryOpen)}
        >
          <div className={`flex items-center min-w-0 ${compact ? "" : "gap-2"}`}>
            <Package size={ICON} className={iconClass} />
            <span className="truncate">{compact ? "" : "Inventory"}</span>
          </div>
          {!compact && (isInventoryOpen ? (
            <ChevronDown size={14} className={chevronClass} />
          ) : (
            <ChevronRight size={14} className={chevronClass} />
          ))}
        </button>
        <div
          className={`overflow-hidden transition-all duration-300 ${
            showChildren && isInventoryOpen ? "max-h-96 opacity-100 mt-0.5" : "max-h-0 opacity-0"
          }`}
        >
          <div className="pl-7 pr-2 py-1 space-y-0.5">
            {inventoryLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={subLinkClass(item.active)}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>,
    );

    const moneyFeatureLinks = [
      (isFullAdminUser || canUse(["admin-wallet", "wallet"])) && {
        label: "Cash wallet",
        to: ap("money-features/cash-wallet"),
        active:
          isActive(ap("money-features/cash-wallet")) ||
          isActive(ap("money-features/wallet")),
        keywords: ["cash", "wallet"],
        icon: Wallet,
      },
      canUse(["gift-card"]) && {
        label: "Gift card",
        to: ap("gift"),
        active: location.pathname.startsWith(ap("gift")),
        keywords: ["gift"],
        icon: Gift,
      },
      (isFullAdminUser ||
        canUse(["referral", "gift-card", "admin-wallet", "reward-wallet", "reward-rules"])) && {
        label: "Overview",
        to: ap("money-features"),
        active:
          location.pathname.endsWith("/money-features") ||
          location.pathname.endsWith("/money-features/"),
        keywords: ["money", "overview"],
        icon: HandCoins,
      },
      (isFullAdminUser || canUse(["reward-wallet", "reward-rules"])) && {
        label: "Points wallet",
        to: ap("money-features/points-wallet"),
        active:
          isActive(ap("money-features/points-wallet")) ||
          isActive(ap("money-features/redeem-coins")) ||
          isActive(ap("rewards")),
        keywords: ["points", "coins", "rewards"],
        icon: Coins,
      },
      canUse(["referral"]) && {
        label: "Refer & earn",
        to: ap("money-features/refer-earn"),
        active:
          isActive(ap("money-features/refer-earn")) ||
          isActive(ap("referral")),
        keywords: ["referral", "refer"],
        icon: Gift,
      },
    ]
      .filter(Boolean)
      .sort((a, b) => a.label.localeCompare(b.label));

    push(
      "Money features",
      [
        "money",
        "wallet",
        "gift",
        "referral",
        "rewards",
        "points",
        ...moneyFeatureLinks.map((l) => l.label),
      ],
      showMoneyFeatures,
      <div key="money-features">
        <button
          type="button"
          onClick={() => setIsMoneyFeaturesOpen(!isMoneyFeaturesOpen)}
          className={groupBtnClass(isMoneyFeaturesSectionActive())}
        >
          <div className={`flex items-center min-w-0 ${compact ? "" : "gap-2"}`}>
            <HandCoins size={ICON} className={iconClass} />
            <span className="truncate">{compact ? "" : "Money features"}</span>
          </div>
          {!compact && (isMoneyFeaturesOpen ? (
            <ChevronDown size={14} className={chevronClass} />
          ) : (
            <ChevronRight size={14} className={chevronClass} />
          ))}
        </button>
        <div
          className={`overflow-hidden transition-all duration-300 ${
            showChildren && isMoneyFeaturesOpen
              ? "max-h-80 opacity-100 mt-0.5"
              : "max-h-0 opacity-0"
          }`}
        >
          <div className="pl-7 pr-2 py-1 space-y-0.5">
            {moneyFeatureLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={subLinkClass(item.active)}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Icon size={12} className="shrink-0" />
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>,
    );

    const communityLinks = [
      {
        label: "Overview",
        to: ap("community"),
        active:
          location.pathname.endsWith("/community") ||
          location.pathname.endsWith("/community/"),
        keywords: ["community", "overview"],
        icon: UsersRound,
      },
      {
        label: "Posts and reels",
        to: ap("community/content"),
        active: isActive(ap("community/content")),
        keywords: ["post", "reel", "content", "moderation", "remove", "restore"],
        icon: Clapperboard,
      },
      {
        label: "Reports",
        to: ap("community/reports"),
        active: isActive(ap("community/reports")),
        keywords: ["report", "moderation", "flag", "hide content"],
        icon: Flag,
      },
      {
        label: "Users",
        to: ap("community/users"),
        active: isActive(ap("community/users")),
        keywords: ["community user", "creator"],
        icon: Users,
      },
      {
        label: "Community orders",
        to: ap("community/orders"),
        active: isActive(ap("community/orders")),
        keywords: ["community order", "attribution", "sales"],
        icon: ShoppingBag,
      },
      {
        label: "Sources",
        to: ap("community/sources"),
        active: isActive(ap("community/sources")),
        keywords: ["source", "instagram"],
        icon: Library,
      },
      {
        label: "Audit log",
        to: ap("community/audit-log"),
        active: isActive(ap("community/audit-log")),
        keywords: ["audit", "moderation log"],
        icon: ScrollText,
      },
      {
        label: "Keywords",
        to: ap("community/keywords"),
        active: isActive(ap("community/keywords")),
        keywords: ["hashtag", "keyword"],
        icon: Hash,
      },
      {
        label: "Community designers",
        to: ap("community/designers"),
        active: isActive(ap("community/designers")),
        keywords: ["verify", "community designer", "isDesigner"],
        icon: Users,
      },
      {
        label: "Projects",
        to: ap("community/projects"),
        active: isActive(ap("community/projects")),
        keywords: ["project", "approve", "reject"],
        icon: FolderKanban,
      },
      {
        label: "Project categories",
        to: ap("community/project-categories"),
        active: isActive(ap("community/project-categories")),
        keywords: ["project category", "category"],
        icon: Tags,
      },
    ];

    push(
      "Community",
      [
        "community",
        "hashtag",
        "keyword",
        "reel",
        "post",
        "report",
        "project",
        ...communityLinks.map((l) => l.label),
      ],
      showCommunity,
      <div key="community">
        <button
          type="button"
          onClick={() => setIsCommunityOpen(!isCommunityOpen)}
          className={groupBtnClass(isCommunitySectionActive())}
        >
          <div className={`flex items-center min-w-0 ${compact ? "" : "gap-2"}`}>
            <UsersRound size={ICON} className={iconClass} />
            <span className="truncate">{compact ? "" : "Community"}</span>
          </div>
          {!compact && (isCommunityOpen ? (
            <ChevronDown size={14} className={chevronClass} />
          ) : (
            <ChevronRight size={14} className={chevronClass} />
          ))}
        </button>
        <div
          className={`overflow-hidden transition-all duration-300 ${
            showChildren && isCommunityOpen
              ? "max-h-[28rem] opacity-100 mt-0.5"
              : "max-h-0 opacity-0"
          }`}
        >
          <div className="pl-7 pr-2 py-1 space-y-0.5">
            {communityLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={subLinkClass(item.active)}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Icon size={12} className="shrink-0" />
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>,
    );

    const earningsLinks = [
      {
        label: "Overview",
        to: ap("earnings"),
        active:
          location.pathname.endsWith("/earnings") ||
          location.pathname.endsWith("/earnings/"),
        keywords: ["earnings", "overview"],
        icon: IndianRupee,
      },
      {
        label: "Policy",
        to: ap("earnings/policy"),
        active: isActive(ap("earnings/policy")),
        keywords: ["policy", "rate"],
        icon: Activity,
      },
      {
        label: "Commissions",
        to: ap("earnings/commissions"),
        active: isActive(ap("earnings/commissions")),
        keywords: ["commission", "ledger"],
        icon: Receipt,
      },
      {
        label: "Payouts",
        to: ap("earnings/payouts"),
        active: isActive(ap("earnings/payouts")),
        keywords: ["payout", "upi", "bank"],
        icon: Wallet,
      },
      {
        label: "Attribution",
        to: ap("earnings/attribution"),
        active: isActive(ap("earnings/attribution")),
        keywords: ["attribution", "content"],
        icon: FileText,
      },
    ];

    push(
      "Earnings",
      [
        "earnings",
        "commission",
        "payout",
        "creator",
        ...earningsLinks.map((l) => l.label),
      ],
      showEarnings,
      <div key="earnings">
        <button
          type="button"
          onClick={() => setIsEarningsOpen(!isEarningsOpen)}
          className={groupBtnClass(isEarningsSectionActive())}
        >
          <div className={`flex items-center min-w-0 ${compact ? "" : "gap-2"}`}>
            <IndianRupee size={ICON} className={iconClass} />
            <span className="truncate">{compact ? "" : "Earnings"}</span>
          </div>
          {!compact && (isEarningsOpen ? (
            <ChevronDown size={14} className={chevronClass} />
          ) : (
            <ChevronRight size={14} className={chevronClass} />
          ))}
        </button>
        <div
          className={`overflow-hidden transition-all duration-300 ${
            showChildren && isEarningsOpen
              ? "max-h-80 opacity-100 mt-0.5"
              : "max-h-0 opacity-0"
          }`}
        >
          <div className="pl-7 pr-2 py-1 space-y-0.5">
            {earningsLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={subLinkClass(item.active)}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Icon size={12} className="shrink-0" />
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>,
    );

    push(
      "Notifications",
      [
        "notification",
        "broadcast",
        "template",
        "email",
        "history",
        "test",
        "sent",
      ],
      canUse(["notification"]),
      <div key="notifications">
        <button
          type="button"
          onClick={() => {
            setIsNotificationOpen((o) => !o);
            if (!isNotificationOpen) setIsTemplatesOpen(false);
          }}
          className={groupBtnClass(isNotificationSectionActive())}
        >
          <div className={`flex items-center min-w-0 ${compact ? "" : "gap-2"}`}>
            <Bell size={ICON} className={iconClass} />
            <span className="truncate">{compact ? "" : "Notifications"}</span>
          </div>
          {!compact && (isNotificationOpen ? (
            <ChevronDown size={14} className={chevronClass} />
          ) : (
            <ChevronRight size={14} className={chevronClass} />
          ))}
        </button>
        <div
          className={`overflow-hidden transition-all duration-300 ${
            showChildren && isNotificationOpen
              ? "max-h-[420px] opacity-100 mt-0.5"
              : "max-h-0 opacity-0"
          }`}
        >
          <div className="pl-4 pr-1 py-1 space-y-0.5 border-l border-brand-800 ml-4">
            <Link
              to={ap("notifications")}
              className={subLinkClass(location.pathname === ap("notifications"))}
            >
              All notifications
            </Link>
            <Link
              to={ap("notifications/sent")}
              className={subLinkClass(isActive(ap("notifications/sent")))}
            >
              All send notifications
            </Link>
            <div>
              <button
                type="button"
                onClick={() => setIsTemplatesOpen((o) => !o)}
                className={`w-full flex items-center justify-between px-3 py-1.5 text-[11px] font-medium rounded-md ${
                  isActive(ap("notifications/templates")) ||
                  isActive(ap("notifications/email-templates")) ||
                  isActive(ap("notifications/whatsapp-templates"))
                    ? "bg-white/10 text-white"
                    : "text-stone-400 hover:bg-white/5 hover:text-stone-200"
                }`}
              >
                Templates
                {isTemplatesOpen ? (
                  <ChevronDown size={12} />
                ) : (
                  <ChevronRight size={12} />
                )}
              </button>
              <div
                className={`overflow-hidden ${isTemplatesOpen ? "max-h-32" : "max-h-0"}`}
              >
                <Link
                  to={ap("notifications/templates")}
                  className="block pl-3 py-1 text-[10px] text-stone-500 hover:text-stone-300"
                >
                  In-app
                </Link>
                <Link
                  to={ap("notifications/email-templates")}
                  className="block pl-3 py-1 text-[10px] text-stone-500 hover:text-stone-300"
                >
                  Email
                </Link>
                <Link
                  to={ap("notifications/whatsapp-templates")}
                  className="block pl-3 py-1 text-[10px] text-stone-500 hover:text-stone-300"
                >
                  WhatsApp
                </Link>
              </div>
            </div>
            <Link
              to={ap("notifications/broadcast")}
              className={subLinkClass(isActive(ap("notifications/broadcast")))}
            >
              Broadcast
            </Link>
            <Link
              to={ap("notifications/segments")}
              className={subLinkClass(isActive(ap("notifications/segments")))}
            >
              Segments
            </Link>
            <Link
              to={ap("notifications/whatsapp-messages")}
              className={subLinkClass(isActive(ap("notifications/whatsapp-messages")))}
            >
              WhatsApp log
            </Link>
            <Link
              to={ap("notifications/history")}
              className="block px-3 py-1.5 text-[11px] text-stone-500 hover:bg-white/5 hover:text-stone-300 rounded-md"
            >
              History
            </Link>
            <Link
              to={ap("notifications/test")}
              className="block px-3 py-1.5 text-[11px] text-stone-500 hover:bg-white/5 hover:text-stone-300 rounded-md"
            >
              Test
            </Link>
          </div>
        </div>
      </div>,
    );

    push(
      "Orders",
      ["order", "orders", "exchange", "refund", "refunds", "support"],
      canUse(["order", "support-room", "refunds"]),
      <div key="orders">
        <button
          type="button"
          onClick={() => setIsOrdersOpen(!isOrdersOpen)}
          className={groupBtnClass(isOrdersSectionActive())}
        >
          <div className={`flex items-center min-w-0 ${compact ? "" : "gap-2"}`}>
            <ShoppingCart size={ICON} className={iconClass} />
            <span className="truncate">{compact ? "" : "Orders"}</span>
          </div>
          {!compact &&
            (isOrdersOpen ? (
              <ChevronDown size={14} className={chevronClass} />
            ) : (
              <ChevronRight size={14} className={chevronClass} />
            ))}
        </button>
        <div
          className={`overflow-hidden transition-all duration-300 ${
            showChildren && isOrdersOpen ? "max-h-96 opacity-100 mt-0.5" : "max-h-0 opacity-0"
          }`}
        >
          <div className="pl-7 pr-2 py-1 space-y-0.5">
            {canUse(["order"]) ? (
              <Link
                to={ap("orders")}
                className={subLinkClass(
                  isActive(ap("orders")) &&
                    !location.pathname.startsWith(ap("exchange-orders")) &&
                    !location.pathname.startsWith(ap("return-orders")) &&
                    !location.pathname.startsWith(ap("orders/stale")) &&
                    !location.pathname.startsWith(ap("orders/support")) &&
                    !location.pathname.startsWith(ap("orders/refunds")),
                )}
              >
                Orders
              </Link>
            ) : null}
            {canUse(["support-room"]) ? (
              <Link
                to={ap("orders/support")}
                className={subLinkClass(isActive(ap("orders/support")))}
              >
                Support Room
              </Link>
            ) : null}
            {canUse(["refunds"]) ? (
              <Link
                to={ap("orders/refunds")}
                className={subLinkClass(isActive(ap("orders/refunds")))}
              >
                Refunds
              </Link>
            ) : null}
            {canUse(["order"]) ? (
              <Link
                to={ap("exchange-orders")}
                className={subLinkClass(isActive(ap("exchange-orders")))}
              >
                Exchange orders
              </Link>
            ) : null}
            {canUse(["order"]) ? (
              <Link
                to={ap("return-orders")}
                className={subLinkClass(isActive(ap("return-orders")))}
              >
                Return orders
              </Link>
            ) : null}
            {canUse(["order"]) ? (
              <Link
                to={ap("orders/stale")}
                className={subLinkClass(isActive(ap("orders/stale")))}
              >
                Stale orders
              </Link>
            ) : null}
          </div>
        </div>
      </div>,
    );

    push(
      "Pincode",
      ["pincode", "pin", "serviceable"],
      canUse(["servicablePincode"]),
      <Link
        key="pincode"
        to={ap("pincode")}
        className={linkClass(isActive(ap("pincode")))}
      >
        <Receipt size={ICON} className={iconClass} />
        <span className="truncate">Pincode</span>
      </Link>,
    );

    const policyChildren = [
      canUse(["exchange"]) && {
        label: "Exchange Policy",
        to: ap("exchange"),
        active: location.pathname.includes(ap("exchange")),
      },
      canUse(["cancel-order", "policies"]) && {
        label: "Cancellation Policy",
        to: ap("cancellation"),
        active: location.pathname.includes(ap("cancellation")),
      },
      canUse(["policies"]) && {
        label: "US Policy",
        to: ap("usp"),
        active: location.pathname.includes(ap("usp")),
      },
    ]
      .filter(Boolean)
      .sort((a, b) => a.label.localeCompare(b.label));

    push(
      "Policy",
      ["policy", "exchange", "cancellation", ...policyChildren.map((c) => c.label)],
      canUse(["exchange", "cancel-order", "policies"]),
      <div key="policy">
        <button
          type="button"
          onClick={() => setIsPolicyOpen(!isPolicyOpen)}
          className={groupBtnClass(false)}
        >
          <div className={`flex items-center min-w-0 ${compact ? "" : "gap-2"}`}>
            <ShoppingCart size={ICON} className={iconClass} />
            <span className="truncate">{compact ? "" : "Policy"}</span>
          </div>
          {!compact && (isPolicyOpen ? (
            <ChevronDown size={14} className={chevronClass} />
          ) : (
            <ChevronRight size={14} className={chevronClass} />
          ))}
        </button>
        <div
          className={`overflow-hidden transition-all duration-300 ${
            showChildren && isPolicyOpen ? "max-h-40 opacity-100 mt-0.5" : "max-h-0 opacity-0"
          }`}
        >
          <div className="pl-7 pr-2 py-1 space-y-0.5">
            {policyChildren.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={subLinkClass(item.active)}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>,
    );

    push(
      "Reviews",
      ["review"],
      canUse(["reviews"]),
      <Link
        key="reviews"
        to={ap("reviews")}
        className={linkClass(isActive(ap("reviews")))}
      >
        <Receipt size={ICON} className={iconClass} />
        <span className="truncate">Reviews</span>
      </Link>,
    );


    push(
      "Referrals",
      ["referral", "refer", "earn", "refer-earn", "refer & earn"],
      canUse(["referral"]),
      <Link
        key="referrals-nav"
        to={ap("money-features/refer-earn")}
        className={linkClass(
          location.pathname.startsWith(ap("referral")) ||
            location.pathname.includes("/money-features/refer-earn") ||
            location.pathname.includes("/money-features/refer"),
        )}
      >
        <Gift size={ICON} className={iconClass} />
        <span className="truncate">Referrals</span>
      </Link>,
    );

    push(
      "Rewards",
      ["rewards", "points", "coins", "wallet", "redeem"],
      isFullAdminUser || canUse(["reward-rules", "reward-wallet", "admin-wallet"]),
      <Link
        key="rewards-nav"
        to={ap("wallet")}
        className={linkClass(
          location.pathname.startsWith(ap("wallet")) ||
            location.pathname.startsWith(ap("rewards")) ||
            location.pathname.includes("/rewards"),
        )}
      >
        <Coins size={ICON} className={iconClass} />
        <span className="truncate">Rewards</span>
      </Link>,
    );

    push(
      "Sections",
      ["section", "sections"],
      canUse(["sections"]),
      <Link
        key="sections"
        to={ap("section")}
        className={linkClass(
          isActive(ap("section")) || location.pathname.startsWith(ap("sections")),
        )}
      >
        <ShoppingCart size={ICON} className={iconClass} />
        <span className="truncate">Sections</span>
      </Link>,
    );

    push(
      "Support Agents",
      ["support", "agent"],
      canUse(["support-agents"]),
      <Link
        key="support-agents"
        to={ap("support-agents")}
        className={linkClass(
          isActive(ap("support-agents")) ||
            location.pathname.startsWith(`${ap("support-agents")}/`),
        )}
      >
        <Headphones size={ICON} className={iconClass} />
        <span className="truncate">Support Agents</span>
      </Link>,
    );

    const userLinks = [
      isFullAdminUser && {
        label: "Fake Users",
        to: ap("users/fake"),
        active: location.pathname.includes(ap("users/fake")),
        keywords: ["fake"],
      },
      {
        label: "User",
        to: ap("users/real"),
        active:
          location.pathname.includes(ap("users/real")) ||
          location.pathname.includes(ap("active-users")),
        keywords: ["real", "active"],
      },
    ]
      .filter(Boolean)
      .sort((a, b) => a.label.localeCompare(b.label));

    push(
      "Users",
      ["users", "fake", "real", "active"],
      canUse(["user"]) || isFullAdminUser,
      <div key="users">
        <button
          type="button"
          onClick={() => setIsUsersOpen(!isUsersOpen)}
          className={groupBtnClass(isUsersSectionActive())}
        >
          <div className={`flex items-center min-w-0 ${compact ? "" : "gap-2"}`}>
            <Users size={ICON} className={iconClass} />
            <span className="truncate">{compact ? "" : "Users"}</span>
          </div>
          {!compact && (isUsersOpen ? (
            <ChevronDown size={14} className={chevronClass} />
          ) : (
            <ChevronRight size={14} className={chevronClass} />
          ))}
        </button>
        <div
          className={`overflow-hidden transition-all duration-300 ${
            showChildren && isUsersOpen ? "max-h-40 opacity-100 mt-0.5" : "max-h-0 opacity-0"
          }`}
        >
          <div className="pl-7 pr-2 py-1 space-y-0.5">
            {userLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={subLinkClass(item.active)}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>,
    );

    push(
      "Warehouse",
      ["warehouse"],
      canUse(["warehouse"]),
      <Link
        key="warehouse"
        to={ap("warehouse")}
        className={linkClass(isActive(ap("warehouse")))}
      >
        <Building2 size={ICON} className={iconClass} />
        <span className="truncate">Warehouse</span>
      </Link>,
    );

    const q = searchQuery.trim();
    const filtered = q
      ? list.filter((item) => matchesQuery(item.label, item.keywords, q))
      : list;

    const dashboard = filtered.filter((item) => item.label === "Dashboard");
    const rest = filtered
      .filter((item) => item.label !== "Dashboard")
      .sort((a, b) => a.label.localeCompare(b.label));

    return [...dashboard, ...rest];
  }, [
    ap,
    location.pathname,
    canUse,
    isActive,
    searchQuery,
    isAnalyticsSectionActive,
    isAnalyticsOpen,
    isBlogSectionActive,
    isBlogOpen,
    isCouponOpen,
    isInventoryOpen,
    isNotificationSectionActive,
    isNotificationOpen,
    isTemplatesOpen,
    isPolicyOpen,
    isUsersOpen,
    isUsersSectionActive,
    isMoneyFeaturesOpen,
    isMoneyFeaturesSectionActive,
    isCommunityOpen,
    isCommunitySectionActive,
    showCommunity,
    isEarningsOpen,
    isEarningsSectionActive,
    showEarnings,
    isOrdersOpen,
    isOrdersSectionActive,
    isInfluencerOpen,
    isDesignerOpen,
    showMoneyFeatures,
    isFullAdminUser,
  ]);

  useEffect(() => {
    if (isInfluencerSectionActive()) setIsInfluencerOpen(true);
    if (isDesignerSectionActive()) setIsDesignerOpen(true);
  }, [location.pathname]);

  useEffect(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;
    if (matchesQuery("Analytics", ["workspace", "events"], q))
      setIsAnalyticsOpen(true);
    if (matchesQuery("Blog", ["blog", "story", "fashion", "category"], q))
      setIsBlogOpen(true);
    if (matchesQuery("Coupons", ["coupon"], q)) setIsCouponOpen(true);
    if (matchesQuery("Inventory", ["stock", "category", "items"], q))
      setIsInventoryOpen(true);
    if (matchesQuery("Notifications", ["broadcast", "template"], q))
      setIsNotificationOpen(true);
    if (matchesQuery("Policy", ["exchange", "cancellation","uspolicy"], q))
      setIsPolicyOpen(true);
    if (matchesQuery("Notifications", ["template", "email"], q))
      setIsTemplatesOpen(true);
    if (matchesQuery("Users", ["fake", "real"], q)) setIsUsersOpen(true);
    if (matchesQuery("Money features", ["wallet", "gift", "referral"], q))
      setIsMoneyFeaturesOpen(true);
    if (matchesQuery("Community", ["community", "hashtag", "reel", "keyword", "project", "order", "source", "audit", "report"], q))
      setIsCommunityOpen(true);
    if (matchesQuery("Earnings", ["earnings", "commission", "payout"], q))
      setIsEarningsOpen(true);
    if (matchesQuery("Referrals", ["referral", "refer", "earn"], q))
      setIsMoneyFeaturesOpen(true);
    if (matchesQuery("Rewards", ["rewards", "points", "coins"], q))
      setIsMoneyFeaturesOpen(true);
    if (matchesQuery("Orders", ["order", "exchange"], q)) setIsOrdersOpen(true);
    if (matchesQuery("Influencer", ["influencer", "coupon"], q)) setIsInfluencerOpen(true);
    if (matchesQuery("Designer", ["designer"], q)) setIsDesignerOpen(true);
  }, [searchQuery]);

  if (entries.length === 0 && searchQuery.trim()) {
    return (
      <p className="px-3 py-6 text-center text-[11px] text-stone-500">
        No menu items match &ldquo;{searchQuery}&rdquo;
      </p>
    );
  }

  return (
    <div className={`${compact ? "[&_.truncate]:hidden" : ""} space-y-0.5`}>
      {entries.map((e) => (
        <SidebarTooltip key={e.label} label={e.label} show={compact} lightMode={lightMode}>
          {e.node}
        </SidebarTooltip>
      ))}
    </div>
  );
}
