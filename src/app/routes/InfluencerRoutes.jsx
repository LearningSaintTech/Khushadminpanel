// InfluencerRoutes.jsx
import { Routes, Route, Navigate } from "react-router-dom";
import Login from "../../portals/influencer/auth/InfluencerLogin";
import VerifyOtpPage from "../../portals/influencer/auth/InfluencerOtp";
import Layout from "../../portals/influencer/layout/InfluencerLayout";
import ProtectedRoute from "../../shared/auth/ProtectedRoute";
import Dashboard from "../../portals/influencer/dashboard/InfluencerDashboard";
import InfluencerAnalytics from "../../portals/influencer/coupons/InfluencerCouponAnalytics";
import InfluencerCoupons from "../../portals/influencer/coupons/InfluencerCoupons";
import InfluencerProfile from "../../portals/influencer/profile/InfluencerProfile";

const InfluencerRoutes = () => {
  return (
    <Routes>
      {/* Public routes - no protection needed */}
      <Route path="login" element={<Login />} />
      <Route path="verify-otp" element={<VerifyOtpPage />} />

      {/* Protected routes - only logged-in users can access */}
      <Route
        element={
          <ProtectedRoute
            allowedRoles={["INFLUENCER"]}
            loginPath="/influencer/login"
            wrongRolePolicy="login"
          />
        }
      >
        <Route element={<Layout />}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="coupon" element={<InfluencerCoupons />} />
          <Route path="analytics" element={<InfluencerAnalytics />} />
          <Route path="profile" element={<InfluencerProfile />} />
        </Route>
      </Route>

      {/* Root / index → redirect to login */}
      <Route index element={<Navigate to="/influencer/login" replace />} />

      {/* Catch-all for unknown paths inside /influencer/* */}
      <Route path="*" element={<Navigate to="/influencer/login" replace />} />
    </Routes>
  );
};

export default InfluencerRoutes;
