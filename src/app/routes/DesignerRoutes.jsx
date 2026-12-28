import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "../../shared/auth/ProtectedRoute";
import DesignerLogin from "../../portals/designer/auth/DesignerLogin";
import DesignerOtp from "../../portals/designer/auth/DesignerOtp";
import DesignerSelectPanel from "../../portals/designer/auth/SelectPanel";
import DesignerLayout from "../../portals/designer/layout/DesignerLayout";
import DesignerDashboard from "../../portals/designer/dashboard/DesignerDashboard";
import DesignerInventoryList from "../../portals/designer/inventory/DesignerInventoryList";
import DesignerInventoryForm from "../../portals/designer/inventory/DesignerInventoryForm";
import DesignerProfile from "../../portals/designer/profile/DesignerProfile";
import DesignerSizeChartManager from "../../portals/designer/size-chart/DesignerSizeChartManager";
import DesignerListingTemplateManager from "../../portals/designer/listing-template/DesignerListingTemplateManager";
import PanelEntryRedirect from "../../shared/auth/PanelEntryRedirect";

const DesignerRoutes = () => {
  return (
    <Routes>
      <Route path="login" element={<DesignerLogin />} />
      <Route path="verify-otp" element={<DesignerOtp />} />
      <Route path="select-panel" element={<DesignerSelectPanel />} />

      <Route
        element={
          <ProtectedRoute
            allowedRoles={["DESIGNER"]}
            loginPath="/designer/login"
            wrongRolePolicy="home"
          >
            <DesignerLayout />
          </ProtectedRoute>
        }
      >
        <Route path="dashboard" element={<DesignerDashboard />} />
        <Route path="inventory" element={<DesignerInventoryList />} />
        <Route path="inventory/create" element={<DesignerInventoryForm />} />
        <Route path="inventory/edit/:id" element={<DesignerInventoryForm />} />
        <Route path="size-chart" element={<DesignerSizeChartManager />} />
        <Route path="listing-template" element={<DesignerListingTemplateManager />} />
        <Route path="profile" element={<DesignerProfile />} />
      </Route>

      <Route
        index
        element={
          <PanelEntryRedirect
            allowedRoles={["DESIGNER", "DESIGNER_OPS"]}
            loginPath="/designer/login"
          />
        }
      />
      <Route path="*" element={<Navigate to="/designer/login" replace />} />
    </Routes>
  );
};

export default DesignerRoutes;
