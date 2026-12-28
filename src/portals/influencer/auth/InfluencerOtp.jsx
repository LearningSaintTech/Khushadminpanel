import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { jwtDecode } from "jwt-decode";

import { verifyOtp, resendOtp, getInfluencerUserId } from "./authApi";
import { setToken, setRole, setUser } from "../../../shared/store/globalSlice";
import { OtpScreen } from "../../../shared/auth/otp/OtpScreen";
import { useOtpInput } from "../../../shared/auth/otp/useOtpInput";

export default function Otp() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const mobile = state?.mobile || "xxxxxxxxxx";

  const code = useOtpInput(() => setError(""));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleVerify = async () => {
    const otpValue = code.otp.join("");
    if (otpValue.length !== 6) {
      setError("Please enter 6-digit OTP");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const userId = getInfluencerUserId();
      if (!userId) throw new Error("User ID not found");

      const res = await verifyOtp(userId, otpValue);
      const token = res?.accessToken || res?.data?.accessToken;

      if (!token) throw new Error("No token received");

      const decoded = jwtDecode(token);
      const role = (decoded?.role || decoded?.userRole || decoded?.type || "").toUpperCase();

      dispatch(setToken(token));
      dispatch(setRole(role));
      dispatch(setUser(decoded));

      // Role-based navigation
      const routes = {
        ADMIN: "/admin/dashboard",
        SUBADMIN: "/subadmin/dashboard",
        DRIVER: "/driver/dashboard",
        INFLUENCER: "/influencer/dashboard",
      };

      navigate(routes[role] || "/", { replace: true });
    } catch (err) {
      setError(err.message || "Verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!code.canResend) return;
    setError("");
    try {
      await resendOtp(getInfluencerUserId());
      code.clearCode();
      code.restartTimer();
    } catch (err) {
      setError(err?.message || "Failed to resend the code");
    }
  };

  return (
    <OtpScreen code={code} phone={mobile} error={error} loading={loading} onSubmit={handleVerify} onResend={handleResend} />
  );
}
