import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "../../shared/auth/ProtectedRoute";
import DriverLogin from "../../portals/driver/auth/DriverLogin";
import DriverOTP from "../../portals/driver/auth/DriverOtp";
import DriverDashboard from "../../portals/driver/dashboard/DriverHome.jsx";
import DriverAppLayout from "../../portals/driver/layout/DriverAppLayout";
import AssignmentDetails from "../../portals/driver/orders/AssignmentDetails.jsx";
import DeliverySuccessPage from "../../portals/driver/orders/DeliverySuccessPage.jsx";
import OrderHistory from "../../portals/driver/orders/OrderHistory.jsx";
import OrderDetailPage from "../../portals/driver/orders/OrderDetailPage.jsx";
import Profile from "../../portals/driver/profile/DriverProfile.jsx";
import EditProfile from "../../portals/driver/profile/EditProfile.jsx";
import DriverNotificationsPage from "../../portals/driver/notifications/DriverNotificationsPage.jsx";

const DriverRoutes = () => {
  return (
    <Routes>
      {/* Auth – no protection */}
      <Route path="login" element={<DriverLogin />} />
      <Route path="verify-otp" element={<DriverOTP />} />

      {/* Protected driver routes – header + bottom nav via layout */}
      <Route
        element={
          <ProtectedRoute
            allowedRoles={["DRIVER"]}
            loginPath="/driver/login"
            wrongRolePolicy="login"
          />
        }
      >
        <Route element={<DriverAppLayout />}>
            <Route path="dashboard" element={<DriverDashboard key="orders" />} />
            <Route path="assignment/:assignmentId" element={<AssignmentDetails />} />
            <Route path="delivery-success" element={<DeliverySuccessPage />} />
            <Route path="exchange-orders" element={<DriverDashboard key="exchange" exchange />} />
            <Route path="order-history" element={<OrderHistory />} />
            <Route path="order-detail" element={<OrderDetailPage />} />
            <Route path="exchange-order-history" element={<Navigate to="/driver/order-history?tab=exchange" replace />} />
            <Route path="notifications" element={<DriverNotificationsPage />} />
            <Route path="profile" element={<Profile />} />
            <Route path="edit-profile" element={<EditProfile />} />
        </Route>
      </Route>

      <Route index element={<Navigate to="/driver/login" replace />} />
      <Route path="*" element={<Navigate to="/driver/login" replace />} />
    </Routes>
  );
};

export default DriverRoutes;
