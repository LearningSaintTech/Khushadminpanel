import { Routes, Route } from "react-router-dom";
import ProtectedRoute from "../../shared/auth/ProtectedRoute";
import Login from "../../portals/admin/features/auth/AdminLogin";
import OTP from "../../portals/admin/features/auth/AdminOtp";
import Layout from "../../portals/admin/layout/AdminLayout";
import { adminPanelChildRoutes } from "./adminPanelChildRoutes";
const AdminRoutes = () => {
  return (
    <Routes>
      {/* Auth Routes - relative to /admin/* */}
      <Route index element={<Login />} />
      <Route path="otp" element={<OTP />} />

      {/* Protected Layout Routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]} loginPath="/admin" wrongRolePolicy="home">
            <Layout basePath="/admin" filterSidebar={false} />
          </ProtectedRoute>
        }
      >
        {adminPanelChildRoutes}
      </Route>

      <Route path="*" element={<h1>404 - Page Not Found</h1>} />
    </Routes>
  );
};

export default AdminRoutes;
