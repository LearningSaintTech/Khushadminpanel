import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Bell, Pin, PinOff } from "lucide-react";
import { useNotification } from "../../../context/NotificationContext";
import { useModuleAccess } from "../../../context/ModuleAccessContext";
import { logout } from "../../../redux/GlobalSlice";
import { subadminApi } from "../../../subadmin/apis/subadminApi";
import logger from "../../../utils/logger.js";
import { logoutUser } from "../../apis/Authapi";
import { cx } from "../../ui/cx";
import { Icon } from "../../ui/icons";
import { Avatar } from "../../ui/ui";
import khushMark from "../../../assets/images/khush-mark.svg";
import { searchMenu, tabName } from "./adminMenu";
import { useFavourites } from "./useFavourites";

const sidebarLog = logger.child("sidebar");
const PIN_KEY = "khush.admin.sidebar.pinned";
// Short waits, so brushing past the menu neither opens it nor snaps it shut.
const OPEN_DELAY = 80;
const CLOSE_DELAY = 200;
const desktopQuery = typeof window !== "undefined" ? window.matchMedia("(min-width: 1024px)") : null;

function useIsDesktop() {
  return useSyncExternalStore(
    (notify) => {
      desktopQuery?.addEventListener("change", notify);
      return () => desktopQuery?.removeEventListener("change", notify);
    },
    () => Boolean(desktopQuery?.matches),
    () => true,
  );
}

/** Closes a popover on an outside click or Escape. */
function useDismiss(open, close) {
  const ref = useRef(null);
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });
  useEffect(() => {
    if (!open) return undefined;
    const onClick = (event) => {
      if (!ref.current?.contains(event.target)) closeRef.current();
    };
    const onKey = (event) => {
      if (event.key === "Escape") closeRef.current();
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return ref;
}

export function KhushMark({ size = 24 }) {
  return <img src={khushMark} alt="" width={size} height={size} className="shrink-0" />;
}

export function NotificationBell({ basePath, align = "left" }) {
  const { unreadCount, dropdownList, markRead, markAllRead, refreshList } = useNotification();
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const inbox = `${basePath}/notifications`;

  return (
    <div className="relative shrink-0" ref={ref}>
      <button
        type="button"
        className="relative rounded-md p-1.5 text-muted transition hover:bg-sunken hover:text-ink"
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
        aria-expanded={open}
        onClick={() => {
          setOpen((value) => !value);
          refreshList(1).catch(() => {});
        }}
      >
        <Bell size={16} />
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 min-w-4 rounded-full bg-danger-600 px-1 text-center text-[10px] leading-4 font-medium text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className={cx("absolute top-full z-50 mt-1.5 w-72 animate-pop-in overflow-hidden rounded-lg border border-line bg-paper shadow-pop", align === "right" ? "right-0" : "left-0")}>
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <span className="text-[13px] font-semibold text-ink">Notifications</span>
            {unreadCount > 0 ? (
              <button type="button" className="text-xs text-brand-700 hover:underline" onClick={() => { markAllRead(); setOpen(false); }}>
                Mark all read
              </button>
            ) : null}
          </div>
          <div className="scrollbar-thin max-h-72 overflow-y-auto">
            {dropdownList.length === 0 ? (
              <p className="px-3 py-5 text-center text-xs text-muted">No notifications</p>
            ) : dropdownList.map((item) => (
              <Link
                key={item._id}
                to={inbox}
                className={cx("block border-b border-line px-3 py-2 last:border-0 hover:bg-sunken", !item.read && "bg-brand-50/60")}
                onClick={() => { markRead(item._id); setOpen(false); }}
              >
                <p className="truncate text-[13px] font-medium text-ink">{item.title}</p>
                {item.body ? <p className="mt-0.5 truncate text-xs text-muted">{item.body}</p> : null}
              </Link>
            ))}
          </div>
          <Link to={inbox} className="block border-t border-line px-3 py-2 text-center text-xs font-medium text-brand-700 hover:bg-sunken" onClick={() => setOpen(false)}>
            See all
          </Link>
        </div>
      ) : null}
    </div>
  );
}

function UserMenu({ basePath, compact }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.global?.user);
  const { rawRole, isFullAdmin } = useModuleAccess();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const isSubadminPanel = basePath === "/subadmin";
  if (compact && open) setOpen(false);
  const role = rawRole === "super_subadmin" ? "Super sub-admin" : isFullAdmin ? "Admin" : "Sub-admin";
  const name = user?.name || role;

  async function signOut() {
    if (leaving) return;
    setLeaving(true);
    try {
      if (isSubadminPanel) await subadminApi.logout();
      else await logoutUser();
    } catch (error) {
      // The local session ends either way.
      sidebarLog.warn("logout failed", { message: error?.message || String(error), status: error?.response?.status });
    }
    dispatch(logout());
    navigate(isSubadminPanel ? "/subadmin/login" : "/admin");
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        className="flex w-full items-center gap-2 rounded-md p-1.5 text-left transition hover:bg-sunken"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${name}, account menu`}
        onClick={() => setOpen((value) => !value)}
      >
        <Avatar name={name} size={26} />
        <span className={cx("min-w-0 flex-1 transition-opacity", compact && "opacity-0")}>
          <span className="block truncate text-xs leading-4 font-medium text-ink">{name}</span>
          <span className="block truncate text-xs leading-4 text-muted">{role}</span>
        </span>
        <Icon name="chevronsUpDown" size={13} className={cx("text-subtle", compact && "hidden")} />
      </button>
      {open ? (
        <div role="menu" className="absolute bottom-full left-0 z-50 mb-1.5 w-52 animate-pop-in rounded-lg border border-line bg-paper p-1 shadow-pop">
          <Link role="menuitem" to={`${basePath}/profile`} className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] text-ink hover:bg-sunken" onClick={() => setOpen(false)}>
            <Icon name="user" size={14} className="text-subtle" />
            Profile
          </Link>
          <button
            type="button"
            role="menuitem"
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] text-danger-700 hover:bg-danger-50 disabled:opacity-60"
            onClick={signOut}
            disabled={leaving}
          >
            <Icon name="logOut" size={14} />
            {leaving ? "Signing out…" : "Sign out"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default function Sidebar({ basePath = "/admin", menu, active, open, onOpenChange }) {
  const location = useLocation();
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  const { canUse } = useModuleAccess();
  const [favourites] = useFavourites();
  const { refreshUnreadCount } = useNotification();
  const searchRef = useRef(null);
  const [query, setQuery] = useState("");
  const [focusSearch, setFocusSearch] = useState(0);
  const [pinned, setPinned] = useState(() => {
    try {
      return localStorage.getItem(PIN_KEY) === "yes";
    } catch {
      return false;
    }
  });
  // On a computer the menu is a strip of icons that opens, pushing the page aside, while the mouse
  // or keyboard focus is on it. Pinning keeps it open.
  const [hovered, setHovered] = useState(false);
  const mouseInside = useRef(false);
  const hoverTimer = useRef(null);
  const compact = isDesktop && !pinned && !hovered;

  const searching = Boolean(query.trim());
  const hits = searchMenu(menu, query);
  const firstMatch = hits[0]?.tab || null;
  // Pages this person may not open are already missing from `menu`, so they drop out here too.
  const favouritePages = favourites
    .map((to) => menu.flatMap((heading) => heading.modules).flatMap((module) => module.tabs.map((tab) => ({ module, tab }))).find((page) => page.tab.to === to))
    .filter(Boolean);
  const showBell = canUse(["notification"]);

  const [lastPath, setLastPath] = useState(location.pathname);

  // On navigation: close the phone drawer, clear the search.
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    if (query) setQuery("");
  }
  useEffect(() => {
    onOpenChange(false);
    // After opening a page from the menu search, let the menu close again.
    if (document.activeElement === searchRef.current) searchRef.current?.blur();
  }, [location.pathname, onOpenChange]);

  useEffect(() => {
    if (showBell) refreshUnreadCount().catch(() => {});
  }, [refreshUnreadCount, showBell]);

  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  function setHoveredSoon(next, delay) {
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setHovered(next), delay);
  }

  function onMouseEnter() {
    mouseInside.current = true;
    setHoveredSoon(true, OPEN_DELAY);
  }

  function onMouseLeave() {
    mouseInside.current = false;
    // Stay open while someone is typing in the menu search.
    if (document.activeElement !== searchRef.current) setHoveredSoon(false, CLOSE_DELAY);
  }

  function onFocus(event) {
    if (event.target === searchRef.current || event.target.matches(":focus-visible")) {
      clearTimeout(hoverTimer.current);
      setHovered(true);
    }
  }

  function onBlur(event) {
    if (!mouseInside.current && !event.currentTarget.contains(event.relatedTarget)) setHoveredSoon(false, CLOSE_DELAY);
  }

  function renderLink({ to, label, icon, section, isActive, hint, highlight }) {
    const LinkIcon = icon;
    return (
      <li key={to} data-section={section}>
        <Link
          to={`${basePath}/${to}`}
          aria-current={isActive ? "page" : undefined}
          className={cx(
            "group/link flex h-8 w-full items-center gap-2.5 overflow-hidden rounded-lg px-1.5 text-[13px] font-medium whitespace-nowrap transition-colors",
            isActive ? "bg-brand-50 font-semibold text-brand-800" : "text-ink-soft hover:bg-sunken hover:text-ink",
            highlight && !isActive && "bg-brand-50",
          )}
        >
          <span className={cx("grid h-6 w-6 shrink-0 place-items-center rounded-md transition-colors", isActive ? "icon-tile shadow-sm" : "bg-brand-100 text-brand-700 group-hover/link:bg-brand-200")}>
            <LinkIcon size={14} />
          </span>
          <span className={cx("min-w-0 flex-1 truncate transition-opacity", compact && "opacity-0")}>
            {label}
            {hint ? <span className="ml-1.5 font-normal text-muted">{hint}</span> : null}
          </span>
        </Link>
      </li>
    );
  }

  const headingClass = cx("px-2 pb-1 text-xs font-semibold whitespace-nowrap text-ink transition-opacity", compact && "opacity-0");

  function togglePinned() {
    const next = !pinned;
    setPinned(next);
    try {
      localStorage.setItem(PIN_KEY, next ? "yes" : "no");
    } catch {
      // Private windows may refuse storage; the choice then lasts for this visit.
    }
  }

  // "/" or Ctrl/Cmd+K jumps to the menu search from anywhere (not while typing in a field).
  useEffect(() => {
    function onKey(event) {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName) || event.target.isContentEditable;
      const slash = event.key === "/" && !typing;
      const ctrlK = event.key?.toLowerCase() === "k" && (event.ctrlKey || event.metaKey);
      if (!slash && !ctrlK) return;
      event.preventDefault();
      onOpenChange(true);
      setFocusSearch((n) => n + 1);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onOpenChange]);

  useEffect(() => {
    if (!focusSearch) return;
    searchRef.current?.focus();
    searchRef.current?.select();
  }, [focusSearch]);

  return (
    <>
      {open ? (
        <button type="button" className="fixed inset-0 z-30 animate-fade-in bg-ink/40 lg:hidden" aria-label="Close menu" onClick={() => onOpenChange(false)} />
      ) : null}
      {/* Holds the menu's place, so the page moves aside as the menu opens and closes. */}
      <div className={cx("hidden shrink-0 transition-[width] duration-200 lg:block", compact ? "w-14" : "w-56")} aria-hidden="true" />
      <aside
        className={cx(
          "fixed inset-y-0 left-0 z-40 flex w-56 flex-col border-r border-line bg-paper transition-[transform,width] duration-200 lg:translate-x-0",
          open ? "translate-x-0 shadow-pop lg:shadow-none" : "-translate-x-full",
          compact && "lg:w-14",
        )}
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        onFocus={onFocus}
        onBlur={onBlur}
        aria-label="Main menu"
        // React 18 drops a boolean `inert`; an empty string sets the attribute.
        inert={!isDesktop && !open ? "" : undefined}
      >
        <div className="flex h-12 shrink-0 items-center gap-2 border-b border-line pr-3 pl-3.5">
          <KhushMark />
          {compact ? null : (
            <>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] leading-4 font-semibold tracking-tight text-ink">Khush</p>
                <p className="truncate text-xs leading-4 text-muted">Admin console</p>
              </div>
              {showBell && isDesktop ? <NotificationBell basePath={basePath} /> : null}
              <button
                type="button"
                className={cx("hidden rounded-md p-1.5 transition hover:bg-sunken hover:text-ink lg:block", pinned ? "text-ink" : "text-muted")}
                onClick={togglePinned}
                aria-pressed={pinned}
                aria-label="Keep the menu open"
                title={pinned ? "Unpin: open on hover" : "Keep the menu open"}
              >
                {pinned ? <PinOff size={14} /> : <Pin size={14} />}
              </button>
              <button type="button" className="rounded-md p-1 text-muted hover:bg-sunken lg:hidden" onClick={() => onOpenChange(false)} aria-label="Close menu">
                <Icon name="x" size={16} />
              </button>
            </>
          )}
        </div>

        <label className="relative mx-2 mt-2.5 block shrink-0">
          <span className="sr-only">Search the menu</span>
          <Icon name="search" size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-subtle" />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && firstMatch) {
                event.preventDefault();
                navigate(`${basePath}/${firstMatch.to}`);
              } else if (event.key === "Escape") {
                setQuery("");
                event.currentTarget.blur();
              }
            }}
            placeholder="Search menu"
            className={cx("h-8 w-full rounded-md border border-line bg-canvas pl-8 text-[13px] text-ink focus:border-brand-500 focus:bg-paper focus:ring-2 focus:ring-brand-100 focus:outline-none [&::-webkit-search-cancel-button]:hidden", compact ? "placeholder:text-transparent" : "pr-8 placeholder:text-muted")}
          />
          {query ? (
            <button type="button" className="absolute top-1/2 right-1 -translate-y-1/2 rounded p-1 text-subtle hover:bg-sunken hover:text-ink" onClick={() => { setQuery(""); searchRef.current?.focus(); }} aria-label="Clear menu search">
              <Icon name="x" size={12} />
            </button>
          ) : compact ? null : (
            <kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded border border-line px-1 text-[10px] leading-4 text-muted">/</kbd>
          )}
        </label>

        <nav className={cx("min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-2 py-3", compact ? "scrollbar-hide" : "scrollbar-thin")}>
          {searching ? (
            hits.length ? (
              <ul className="space-y-0.5" aria-label="Matching pages">
                {hits.map(({ module, tab }) => renderLink({
                  to: tab.to,
                  label: tabName(tab),
                  hint: tabName(tab) === module.title ? null : module.title,
                  icon: module.icon,
                  section: module.section,
                  isActive: active?.tab.to === tab.to,
                  highlight: tab === firstMatch,
                }))}
              </ul>
            ) : <p className="px-2 py-2 text-[13px] text-muted">Nothing in the menu matches “{query.trim()}”.</p>
          ) : (
            <>
              {favouritePages.length ? (
                <div className="mb-2 border-b border-line pb-2">
                  <p className={headingClass}>Favourites</p>
                  <ul className="space-y-0.5" aria-label="Favourites">
                    {favouritePages.map(({ module, tab }) => renderLink({ to: tab.to, label: tabName(tab), icon: module.icon, section: module.section }))}
                  </ul>
                </div>
              ) : null}
              {menu.map((heading) => (
                <div key={heading.title} className="mt-2 border-t border-line pt-2 first:mt-0 first:border-t-0 first:pt-0">
                  <p className={headingClass}>{heading.title}</p>
                  <ul className="space-y-0.5" aria-label={heading.title}>
                    {heading.modules.map((module) => renderLink({
                      to: module.tabs[0].to,
                      label: module.title,
                      icon: module.icon,
                      section: module.section,
                      isActive: active?.module.id === module.id,
                    }))}
                  </ul>
                </div>
              ))}
            </>
          )}
        </nav>

        <div className="shrink-0 border-t border-line p-2">
          <UserMenu basePath={basePath} compact={compact} />
        </div>
      </aside>
    </>
  );
}
