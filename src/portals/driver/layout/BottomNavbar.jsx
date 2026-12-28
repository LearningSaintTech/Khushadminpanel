import { NavLink } from "react-router-dom";
import { Home, ShoppingBag, User } from "lucide-react";

const LINKS = [
  { to: "/driver/dashboard", label: "Home", icon: Home },
  { to: "/driver/order-history", label: "History", icon: ShoppingBag },
  { to: "/driver/profile", label: "Profile", icon: User },
];

export default function BottomNavbar() {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-xl">
        {LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              `flex h-16 flex-1 flex-col items-center justify-center gap-1 border-t-2 text-[12px] font-medium ${isActive ? "border-brand-600 text-ink" : "border-transparent text-muted"}`
            }
          >
            <link.icon size={20} aria-hidden />
            {link.label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
