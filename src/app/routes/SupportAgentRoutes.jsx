import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "../../shared/auth/ProtectedRoute";
import SupportAgentLogin from "../../portals/support-agent/auth/SupportAgentLogin";
import SupportAgentOtp from "../../portals/support-agent/auth/SupportAgentOtp";
import SupportAgentLayout from "../../portals/support-agent/layout/SupportAgentLayout";
import TicketList from "../../portals/support-agent/tickets/TicketList";
import TicketDetail from "../../portals/support-agent/tickets/TicketDetail";

export default function SupportAgentRoutes() {
  return (
    <Routes>
      <Route path="login" element={<SupportAgentLogin />} />
      <Route path="otp" element={<SupportAgentOtp />} />
      <Route path="verify-otp" element={<Navigate to="/support-agent/otp" replace />} />

      <Route
        element={
          <ProtectedRoute
            allowedRoles={["AGENT"]}
            loginPath="/support-agent/login"
            wrongRolePolicy="login"
          />
        }
      >
        <Route element={<SupportAgentLayout />}>
          <Route path="tickets" element={<TicketList />} />
          <Route path="tickets/:id" element={<TicketDetail />} />
          <Route path="dashboard" element={<Navigate to="/support-agent/tickets" replace />} />
        </Route>
      </Route>

      <Route index element={<Navigate to="/support-agent/login" replace />} />
      <Route path="*" element={<Navigate to="/support-agent/login" replace />} />
    </Routes>
  );
}
