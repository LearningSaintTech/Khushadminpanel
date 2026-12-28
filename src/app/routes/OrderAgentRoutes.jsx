import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "../../shared/auth/ProtectedRoute";
import OrderAgentLogin from "../../portals/order-agent/auth/OrderAgentLogin";
import OrderAgentOtp from "../../portals/order-agent/auth/OrderAgentOtp";
import OrderAgentLayout from "../../portals/order-agent/layout/OrderAgentLayout";
import OrderAgentWorkspaceGate from "../../portals/order-agent/layout/OrderAgentWorkspaceGate";
import OrderAgentListPage from "../../portals/order-agent/list/OrderAgentListPage";
import StaleOrdersPage from "../../portals/order-agent/stale/StaleOrdersPage";
import AnalyticsPage from "../../portals/order-agent/analytics/AnalyticsPage";
import OrderProcessPage from "../../portals/order-agent/processing/OrderProcessPage";

export default function OrderAgentRoutes() {
  return (
    <Routes>
      <Route path="login" element={<OrderAgentLogin />} />
      <Route path="otp" element={<OrderAgentOtp />} />

      <Route
        element={
          <ProtectedRoute
            allowedRoles={["ORDER_AGENT"]}
            loginPath="/order-agent/login"
            wrongRolePolicy="login"
          />
        }
      >
        <Route
          element={
            <OrderAgentWorkspaceGate>
              <OrderAgentLayout />
            </OrderAgentWorkspaceGate>
          }
        >
          <Route
            path="orders"
            element={<OrderAgentListPage section="orders" showProviderFilter />}
          />
          <Route
            path="exchange"
            element={<OrderAgentListPage section="exchange" exchangeOnly />}
          />
          <Route
            path="returns"
            element={<OrderAgentListPage section="returns" returnOnly />}
          />
          <Route path="order-process" element={<OrderProcessPage />} />
          <Route path="stale-orders" element={<StaleOrdersPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="dashboard" element={<Navigate to="/order-agent/orders" replace />} />
          <Route path="processing" element={<Navigate to="/order-agent/order-process" replace />} />
        </Route>
      </Route>

      <Route index element={<Navigate to="/order-agent/login" replace />} />
      <Route path="*" element={<Navigate to="/order-agent/login" replace />} />
    </Routes>
  );
}
