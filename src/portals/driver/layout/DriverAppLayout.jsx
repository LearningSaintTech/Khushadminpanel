import { Outlet } from "react-router-dom";
import BottomNavbar from "./BottomNavbar";
import DriverHeader from "./DriverHeader";

/** Every signed-in driver page: header on top, menu at the bottom, one phone-wide column between. */
export default function DriverAppLayout() {
  return (
    <div className="min-h-screen bg-canvas pb-20">
      <DriverHeader />
      <main className="mx-auto max-w-xl">
        <Outlet />
      </main>
      <BottomNavbar />
    </div>
  );
}
