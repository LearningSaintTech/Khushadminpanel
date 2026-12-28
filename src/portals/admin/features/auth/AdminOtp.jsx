import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { jwtDecode } from "jwt-decode";
import { verifyOtp, resendOtp } from "./authApi";
import {
  setLoading,
  setError,
  clearError,
  setToken,
  setRole,
  logout,
} from "../../../../shared/store/globalSlice";
import { clearOtherPanelSessions } from "../../../../shared/auth/authRole";
import { selectLoading, selectError } from "../../../../shared/store/globalSelectors";
import { isLoggingEnabled } from "../../../../shared/lib/logLevel";
import { useOtpInput } from "../../../../shared/auth/otp/useOtpInput";
import { OtpScreen } from "../../../../shared/auth/otp/OtpScreen";

const isDevAuthLog =
  Boolean(import.meta.env?.DEV) || isLoggingEnabled();

export default function OTP() {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const loading = useSelector(selectLoading);
  const error = useSelector(selectError);

  const phone = location.state?.phone || sessionStorage.getItem("admin_phone") || "XXXXXXXXXX";
  const userId = location.state?.userId || sessionStorage.getItem("admin_userId") || null;

  const code = useOtpInput(() => dispatch(clearError()));
  const { setIsValid, canResend } = code;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const otpValue = code.otp.join("");

    if (isDevAuthLog) {
      console.log("[OTP] verify submit", {
        userId,
        otpLength: otpValue.length,
        phone,
      });
    }

    if (otpValue.length !== 6) {
      if (isDevAuthLog) console.warn("[OTP] invalid otp length", otpValue.length);
      setIsValid(false);
      return;
    }

    if (!userId) {
      console.error("[OTP] missing userId — cannot verify");
      dispatch(setError("User ID is missing. Please login again."));
      setIsValid(false);
      return;
    }

    dispatch(clearError());
    dispatch(setLoading(true));
    setIsValid(true);
    setIsSubmitting(true);

    try {
      const res = await verifyOtp({ userId, otp: otpValue });
      if (isDevAuthLog) {
        console.log("[OTP] verifyOtp response", {
          success: res?.success,
          message: res?.message,
          hasAccessToken: Boolean(res?.data?.accessToken),
        });
      }

      if (res.success) {
        const accessToken = res.data.accessToken;

        dispatch(setToken(accessToken));

        const decoded = jwtDecode(accessToken);
        const role = decoded?.role?.toUpperCase();
        if (isDevAuthLog) {
          console.log("[OTP] token decoded", {
            role,
            decodedKeys: decoded ? Object.keys(decoded) : [],
          });
        }

        if (!role) throw new Error("Role not found in token");

        clearOtherPanelSessions(role);
        dispatch(setRole(role));

        switch (role) {
          case "ADMIN":
            if (isDevAuthLog) console.log("[OTP] navigate → /admin/dashboard");
            navigate("/admin/dashboard", { replace: true });
            break;
          case "SUBADMIN":
          case "SUPER_SUBADMIN":
            if (isDevAuthLog) console.log("[OTP] navigate → /subadmin/dashboard");
            navigate("/subadmin/dashboard", { replace: true });
            break;
          case "DESIGNER":
            if (isDevAuthLog) console.log("[OTP] navigate → /designer/dashboard");
            navigate("/designer/dashboard", { replace: true });
            break;
          case "INFLUENCER":
            if (isDevAuthLog) console.log("[OTP] navigate → /influencer/dashboard");
            navigate("/influencer/dashboard", { replace: true });
            break;
          case "DRIVER":
            if (isDevAuthLog) console.log("[OTP] navigate → /driver/dashboard");
            navigate("/driver/dashboard", { replace: true });
            break;
          default: {
            console.warn("[OTP] role not allowed on admin login", role);
            dispatch(logout());
            dispatch(setError("This account is not allowed on admin login."));
            break;
          }
        }
      } else {
        if (isDevAuthLog) console.warn("[OTP] verify failed", res);
        setIsValid(false);
        dispatch(setError(res.message || "Invalid OTP"));
      }
    } catch (err) {
      console.error("[OTP] verify error", err);
      setIsValid(false);
      dispatch(setError(err.message || "Verification failed"));
    } finally {
      dispatch(setLoading(false));
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!canResend) return;
    if (!userId) {
      dispatch(setError("User ID is missing"));
      return;
    }

    try {
      dispatch(clearError());
      dispatch(setLoading(true));
      if (isDevAuthLog) console.log("[OTP] resend →", { userId });

      const res = await resendOtp({ userId });
      if (isDevAuthLog) console.log("[OTP] resend ←", res);

      if (res.success) {
        code.clearCode();
        code.restartTimer();
      } else {
        dispatch(setError(res.message || "Failed to resend OTP"));
      }
    } catch (err) {
      console.error("[OTP] resend error", err);
      dispatch(setError(err.message || "Failed to resend OTP"));
    } finally {
      dispatch(setLoading(false));
    }
  };

  return (
    <OtpScreen
      code={code}
      phone={phone}
      error={error}
      loading={loading}
      busy={loading || isSubmitting}
      onSubmit={handleSubmit}
      onResend={handleResend}
    />
  );
}
