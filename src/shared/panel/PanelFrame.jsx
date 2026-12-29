import { Suspense, useLayoutEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { getRelativePanelPath } from "../auth/adminPanelModuleMap";
import { CrumbsContext } from "../ui/crumbsContext";
import { Icon } from "../ui/icons";
import { findActive } from "./menuTools";
import ModuleHeader from "./ModuleHeader";
import PageError from "./PageError";
import PageLoading from "./PageLoading";
import PanelSidebar, { KhushMark, NotificationBell } from "./PanelSidebar";

/**
 * The frame every staff panel sits in: menu on the left, page name and tabs on top, the page below.
 * A panel brings its own `menu` (see menuTools.js), `title` (under the logo) and `account` (see UserMenu).
 */
export default function PanelFrame({ basePath, title, menu, account, showBell = false, controls, children }) {
  const { pathname, search } = useLocation();
  const [crumbsSlot, setCrumbsSlot] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const relPath = getRelativePanelPath(pathname, basePath).replace(/\/+$/, "");
  const active = findActive(menu, relPath, search);
  const section = active?.module.section || "staff";
  // On a tab's own page the header already names it, so the page's title is for screen readers only.
  const isTabPage = active?.tab.to.split("?")[0] === relPath;

  // On <html>, so pop-ups rendered outside this frame take the area's colour too.
  useLayoutEffect(() => {
    document.documentElement.dataset.section = section;
    return () => {
      delete document.documentElement.dataset.section;
    };
  }, [section]);

  return (
    <CrumbsContext.Provider value={crumbsSlot}>
      <div className="flex h-screen overflow-hidden bg-canvas">
        <PanelSidebar
          basePath={basePath}
          title={title}
          menu={menu}
          active={active}
          account={account}
          showBell={showBell}
          open={menuOpen}
          onOpenChange={setMenuOpen}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-paper px-3 lg:hidden">
            <button type="button" className="-ml-1 rounded-md p-1.5 text-ink-soft hover:bg-sunken" onClick={() => setMenuOpen(true)} aria-label="Open menu">
              <Icon name="menu" size={18} />
            </button>
            <KhushMark size={22} />
            <span className="flex-1 text-[13px] font-semibold text-ink">Khush</span>
            {showBell ? <NotificationBell basePath={basePath} align="right" /> : null}
          </header>
          {active ? <ModuleHeader basePath={basePath} active={active} onSlot={setCrumbsSlot} controls={controls} /> : null}
          <main
            className="admin-page scrollbar-thin relative min-h-0 flex-1 overflow-auto p-2.5 sm:px-4"
            data-tab-page={isTabPage || undefined}
          >
            <PageError>
              <Suspense fallback={<PageLoading />}>{children}</Suspense>
            </PageError>
          </main>
        </div>
      </div>
    </CrumbsContext.Provider>
  );
}
