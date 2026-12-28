import { LayoutDashboard, Ticket, UserCircle } from "lucide-react";

export const INFLUENCER_MENU = [
  {
    title: "My work",
    modules: [
      {
        id: "dashboard",
        title: "Dashboard",
        icon: LayoutDashboard,
        section: "overview",
        tabs: [{ to: "dashboard", label: "Dashboard" }],
      },
      {
        id: "coupons",
        title: "Coupons",
        icon: Ticket,
        section: "marketing",
        tabs: [
          { to: "coupon", label: "My coupons", keywords: "discount code" },
          { to: "analytics", label: "Results", name: "Coupon results", keywords: "analytics sales uses revenue" },
        ],
      },
      {
        id: "profile",
        title: "Profile",
        icon: UserCircle,
        section: "staff",
        tabs: [{ to: "profile", label: "Profile" }],
      },
    ],
  },
];
