import { useState } from "react";
import { useDispatch } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import { setRole, setToken } from "../../../shared/store/globalSlice";
import { subadminApi } from "../subadminApi";
import { OtpScreen } from "../../../shared/auth/otp/OtpScreen";
import { useOtpInput } from "../../../shared/auth/otp/useOtpInput";
import { SignInAgain } from "../../../shared/auth/AuthCard";

export default function SubadminOtp() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const stateUserId = location.state?.userId;
  const statePhone = location.state?.phone || sessionStorage.getItem("subadminPhone") || "";
  const userId = stateUserId || sessionStorage.getItem("subadminUserId");

  const code = useOtpInput(() => setError(""));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const maskedPhone = statePhone
    ? `${statePhone.slice(0, 2)}******${statePhone.slice(-2)}`
    : "**********";

  const handleVerify = async () => {
    if (!userId) {
      setError("Session expired. Please login again.");
      navigate("/subadmin/login", { replace: true });
      return;
    }

    const otpValue = code.otp.join("");
    if (otpValue.length !== 6) {
      setError("Enter full 6-digit OTP");
      return;
    }

    setError("");
    setLoading(true);
    try {
      const res = await subadminApi.verifyOtp({ userId, otp: otpValue });
      const payload = res?.data ?? res;
      const token = payload?.accessToken;
      let role = String(payload?.role || payload?.user?.role || "").toUpperCase();

      if (!token) throw new Error("Verification failed. Try again.");
      if (!role) {
        try {
          const decoded = jwtDecode(token);
          role = String(decoded?.role || decoded?.userRole || "").toUpperCase();
        } catch {
          // Ignore decode failures; role validation below will handle it.
        }
      }
      if (role !== "SUBADMIN" && role !== "SUPER_SUBADMIN") {
        throw new Error("This account is not allowed on subadmin login.");
      }

      dispatch(setToken(token));
      dispatch(setRole(role));
      navigate("/subadmin/dashboard", { replace: true });
    } catch (err) {
      const msg = typeof err === "string" ? err : err?.message || "Invalid OTP";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!userId || !code.canResend) return;
    setError("");
    try {
      await subadminApi.resendOtp({ userId });
      code.clearCode();
      code.restartTimer();
    } catch (err) {
      const msg = typeof err === "string" ? err : err?.message || "Failed to resend OTP";
      setError(msg);
    }
  };

  if (!userId) return <SignInAgain onBack={() => navigate("/subadmin/login", { replace: true })} />;

  return (
    <OtpScreen code={code} phone={maskedPhone} error={error} loading={loading} onSubmit={handleVerify} onResend={handleResend} />
  );
}
