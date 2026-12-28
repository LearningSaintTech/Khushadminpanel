import { useLayoutEffect, useMemo, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar, { KhushMark, NotificationBell } from "./sidebar";
import ModuleHeader from "./ModuleHeader";
import { CrumbsContext } from "../../ui/crumbsContext";
import { AdminPanelBasePathProvider, useAdminPanelBasePath } from "../../../context/AdminPanelBasePathContext";
import { ModuleAccessProvider, useModuleAccess } from "../../../context/ModuleAccessContext";
import SubadminModuleGate from "../../../components/SubadminModuleGate";
import { canAccessPanelPath, getRelativePanelPath } from "../../../config/adminPanelModuleMap";
import { Icon } from "../../ui/icons";
import { findActive, visibleMenu } from "./adminMenu";

function LayoutInner() {
  const [crumbsSlot, setCrumbsSlot] = useState(null);
  const basePath = useAdminPanelBasePath();
  const { canUse, isFullAdmin } = useModuleAccess();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const menu = useMemo(
    () => visibleMenu((tab) => canAccessPanelPath({ pathname: `${basePath}/${tab.to}`, basePath, isFullAdmin, canUse })),
    [basePath, canUse, isFullAdmin],
  );
  const relPath = getRelativePanelPath(pathname, basePath).replace(/\/+$/, "");
  const active = findActive(menu, relPath);
  const section = active?.module.section || "staff";
  // On a tab's own page the header already names it, so the page's title is for screen readers only.
  const isTabPage = active?.tab.to === relPath;

  // On <html>, so pop-ups rendered outside this layout take the area's colour too.
  useLayoutEffect(() => {
    document.documentElement.dataset.section = section;
    return () => {
      delete document.documentElement.dataset.section;
    };
  }, [section]);

  return (
    <CrumbsContext.Provider value={crumbsSlot}>
      <div className="flex h-screen overflow-hidden bg-canvas">
        <Sidebar basePath={basePath} menu={menu} active={active} open={menuOpen} onOpenChange={setMenuOpen} />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-paper px-3 lg:hidden">
            <button type="button" className="-ml-1 rounded-md p-1.5 text-ink-soft hover:bg-sunken" onClick={() => setMenuOpen(true)} aria-label="Open menu">
              <Icon name="menu" size={18} />
            </button>
            <KhushMark size={22} />
            <span className="flex-1 text-[13px] font-semibold text-ink">Khush</span>
            {canUse(["notification"]) ? <NotificationBell basePath={basePath} align="right" /> : null}
          </header>
          {active ? <ModuleHeader basePath={basePath} active={active} onSlot={setCrumbsSlot} /> : null}
          <main
            className="admin-page scrollbar-thin min-h-0 flex-1 overflow-auto p-2.5 sm:px-4"
            data-tab-page={isTabPage || undefined}
          >
            <SubadminModuleGate>
              <Outlet />
            </SubadminModuleGate>
          </main>
        </div>
      </div>
    </CrumbsContext.Provider>
  );
}

/** @param {{ basePath?: string, filterSidebar?: boolean }} props */
export default function Layout({ basePath = "/admin", filterSidebar = false }) {
  return (
    <AdminPanelBasePathProvider basePath={basePath}>
      <ModuleAccessProvider basePath={basePath} filterByModules={filterSidebar}>
        <LayoutInner />
      </ModuleAccessProvider>
    </AdminPanelBasePathProvider>
  );
}
