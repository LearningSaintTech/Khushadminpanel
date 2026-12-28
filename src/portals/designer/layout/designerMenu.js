import { FileText, LayoutDashboard, Package, Ruler, UserCircle } from "lucide-react";

export const DESIGNER_MENU = [
  {
    title: "My work",
    modules: [
      { id: "dashboard", title: "Dashboard", icon: LayoutDashboard, section: "overview", tabs: [{ to: "dashboard", label: "Dashboard" }] },
      { id: "designs", title: "My designs", icon: Package, section: "designers", tabs: [{ to: "inventory", label: "My designs", keywords: "inventory stock style sku" }] },
    ],
  },
  {
    title: "Templates",
    modules: [
      { id: "size-chart", title: "Size charts", icon: Ruler, section: "products", tabs: [{ to: "size-chart", label: "Size charts", keywords: "measurements" }] },
      { id: "listing-template", title: "Listing text", icon: FileText, section: "products", tabs: [{ to: "listing-template", label: "Listing text", keywords: "description care seo copy" }] },
    ],
  },
  {
    title: "Me",
    modules: [{ id: "profile", title: "Profile", icon: UserCircle, section: "staff", tabs: [{ to: "profile", label: "Profile" }] }],
  },
];
