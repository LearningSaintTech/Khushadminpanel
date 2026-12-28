import { useState } from "react";
import { useDispatch } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import { setRole, setToken } from "../../../shared/store/globalSlice";
import { clearOtherPanelSessions } from "../../../shared/auth/authRole";
import { designerApi } from "../designerApi";
import { OtpScreen } from "../../../shared/auth/otp/OtpScreen";
import { useOtpInput } from "../../../shared/auth/otp/useOtpInput";

const DESIGNER_OPS_PHONE = "9956216407";

export default function DesignerOtp() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const stateUserId = location.state?.userId;
  const otpSentTo =
    location.state?.otpSentTo ||
    sessionStorage.getItem("designerOtpSentTo") ||
    location.state?.phone ||
    sessionStorage.getItem("designerPhone") ||
    DESIGNER_OPS_PHONE;
  const userId = stateUserId || sessionStorage.getItem("designerUserId");
  const code = useOtpInput(() => setError(""));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleVerify = async () => {
    const otpValue = code.otp.join("");
    if (!userId || otpValue.length !== 6) {
      setError("Enter full 6-digit OTP");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await designerApi.verifyOtp({ userId, otp: otpValue });
      const payload = res?.data ?? res;
      const token = payload?.accessToken;
      if (!token) throw new Error("Verification failed");
      let role = String(payload?.role || "").toUpperCase();
      if (!role) role = String(jwtDecode(token)?.role || "").toUpperCase();

      if (payload?.requiresPanelSelection || role === "DESIGNER_OPS") {
        clearOtherPanelSessions("DESIGNER_OPS");
        dispatch(setToken(token));
        dispatch(setRole("DESIGNER_OPS"));
        if (Array.isArray(payload?.designers)) {
          sessionStorage.setItem("designerPanelOptions", JSON.stringify(payload.designers));
        }
        navigate("/designer/select-panel", { replace: true });
        return;
      }

      if (role !== "DESIGNER") throw new Error("This account is not allowed on designer login.");
      clearOtherPanelSessions(role);
      dispatch(setToken(token));
      dispatch(setRole(role));
      navigate("/designer/dashboard", { replace: true });
    } catch (err) {
      setError(typeof err === "string" ? err : err?.message || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!userId || !code.canResend) return;
    try {
      const res = await designerApi.resendOtp({ userId });
      const payload = res?.data ?? res;
      if (payload?.otpSentTo) {
        sessionStorage.setItem("designerOtpSentTo", String(payload.otpSentTo));
      }
      code.clearCode();
      code.restartTimer();
    } catch (err) {
      setError(typeof err === "string" ? err : err?.message || "Failed to resend OTP");
    }
  };

  return (
    <OtpScreen code={code} phone={String(otpSentTo).slice(-10)} error={error} loading={loading} onSubmit={handleVerify} onResend={handleResend} />
  );
}
