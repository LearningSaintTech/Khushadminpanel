import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "../../shared/auth/ProtectedRoute";
import { STAFF_PANEL_ROLES } from "../../shared/auth/authRole";
import Layout from "../../portals/admin/layout/AdminLayout";
import SubadminLogin from "../../portals/subadmin/auth/SubadminLogin";
import SubadminOtp from "../../portals/subadmin/auth/SubadminOtp";
import { adminPanelChildRoutes } from "./adminPanelChildRoutes";

const SubAdminRoutes = () => {
  return (
    <Routes>
      <Route path="login" element={<SubadminLogin />} />
      <Route path="verify-otp" element={<SubadminOtp />} />

      <Route
        element={
          <ProtectedRoute
            allowedRoles={STAFF_PANEL_ROLES}
            loginPath="/subadmin/login"
            wrongRolePolicy="home"
          >
            <Layout basePath="/subadmin" filterSidebar />
          </ProtectedRoute>
        }
      >
        {adminPanelChildRoutes}
      </Route>

      <Route index element={<Navigate to="/subadmin/login" replace />} />
      <Route path="*" element={<Navigate to="/subadmin/login" replace />} />
    </Routes>
  );
};

export default SubAdminRoutes;
