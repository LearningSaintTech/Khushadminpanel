import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useDispatch } from "react-redux";
import { driverVerifyOtp, driverResendOtp } from "../driverApi";
import { setToken, setRole } from "../../../shared/store/globalSlice";
import { OtpScreen } from "../../../shared/auth/otp/OtpScreen";
import { useOtpInput } from "../../../shared/auth/otp/useOtpInput";
import { SignInAgain } from "../../../shared/auth/AuthCard";
import { anyErrorText } from "../../../shared/api/errorText";

export default function Otp() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const stateUserId = location.state?.userId;
  const statePhone = location.state?.phone || "";
  const storedUserId = sessionStorage.getItem("driverUserId");
  const userId = stateUserId || storedUserId;

  const code = useOtpInput(() => setError(""));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const maskedPhone = statePhone
    ? `${statePhone.slice(0, 2)}******${statePhone.slice(-2)}`
    : "**********";

  const handleVerify = async () => {
    if (!userId) {
      setError("Session expired. Please login again.");
      navigate("/driver/login");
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
      const data = await driverVerifyOtp({ userId, otp: otpValue });
      const payload = data?.data ?? data;
      const token = payload?.accessToken ?? data?.accessToken;
      if (token) {
        dispatch(setToken(token));
        dispatch(setRole("DRIVER"));
        navigate("/driver/dashboard", { replace: true });
      } else {
        setError("Verification failed. Try again.");
      }
    } catch (err) {
      setError(typeof err === "string" ? err : err?.message || "Invalid OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!code.canResend || !userId) return;
    setError("");
    try {
      await driverResendOtp({ userId });
      code.clearCode();
      code.restartTimer();
    } catch (err) {
      setError(anyErrorText(err, "Failed to resend OTP"));
    }
  };

  if (!userId) return <SignInAgain onBack={() => navigate("/driver/login", { replace: true })} />;

  return (
    <OtpScreen code={code} phone={maskedPhone} error={error} loading={loading} onSubmit={handleVerify} onResend={handleResend} />
  );
}
