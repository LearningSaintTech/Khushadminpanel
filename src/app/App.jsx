import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { NotificationProvider } from "../shared/context/NotificationContext";
import { NotificationSocketConnector } from "../shared/context/NotificationSocketConnector";
import SubadminPreferredPathRedirect from "../shared/auth/SubadminPreferredPathRedirect";
import RootRoleRedirect from "../shared/auth/RootRoleRedirect";
import PageError from "../shared/panel/PageError";
import PageLoading from "../shared/panel/PageLoading";

// Each panel is downloaded only when someone opens it.
const AdminRoutes = lazy(() => import("./routes/AdminRoutes"));
const InfluencerRoutes = lazy(() => import("./routes/InfluencerRoutes"));
const DriverRoutes = lazy(() => import("./routes/DriverRoutes"));
const SupportAgentRoutes = lazy(() => import("./routes/SupportAgentRoutes"));
const OrderAgentRoutes = lazy(() => import("./routes/OrderAgentRoutes"));
const SubAdminRoutes = lazy(() => import("./routes/SubadminRoutes"));
const DesignerRoutes = lazy(() => import("./routes/DesignerRoutes"));

function App() {
  return (
    <NotificationProvider>
      <SubadminPreferredPathRedirect />
      <NotificationSocketConnector />
      <Toaster
        position="bottom-center"
        toastOptions={{
          duration: 4000,
          style: { fontSize: "14px" },
        }}
      />
      <PageError>
      <Suspense fallback={<PageLoading full />}>
      <Routes>
      {/* Admin Routes */}
      <Route path="/admin/*" element={<AdminRoutes />} />
      
      {/* Influencer Routes */}
      <Route path="/influencer/*" element={<InfluencerRoutes />} />
      
      {/* Driver Routes */}
       <Route path="/driver/*" element={<DriverRoutes />} />

      {/* Support Agent Routes */}
      <Route path="/support-agent/*" element={<SupportAgentRoutes />} />

      {/* Order Agent Routes */}
      <Route path="/order-agent/*" element={<OrderAgentRoutes />} />
      
      {/* SubAdmin Routes */}
      <Route path="/subadmin/*" element={<SubAdminRoutes />} />

      {/* Designer Routes */}
      <Route path="/designer/*" element={<DesignerRoutes />} />
      
      <Route path="/" element={<RootRoleRedirect />} />

      {/* Unknown paths: role-aware home/login, not always admin */}
      <Route path="*" element={<RootRoleRedirect />} />
      </Routes>
      </Suspense>
      </PageError>
    </NotificationProvider>
  );
}

export default App;
