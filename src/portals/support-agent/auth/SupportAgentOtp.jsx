import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { jwtDecode } from "jwt-decode";
import { supportAgentResendOtp, supportAgentVerifyOtp } from "../supportAgentApi";
import {
  setLoading,
  setError,
  clearError,
  setToken,
  setRole,
} from "../../../shared/store/globalSlice";
import { clearOtherPanelSessions } from "../../../shared/auth/authRole";
import { selectLoading, selectError } from "../../../shared/store/globalSelectors";
import { useOtpInput } from "../../../shared/auth/otp/useOtpInput";
import { OtpScreen } from "../../../shared/auth/otp/OtpScreen";
import { SignInAgain } from "../../../shared/auth/AuthCard";

const STORAGE_AGENT_ID = "supportAgent_agentId";
const STORAGE_PHONE = "supportAgent_phone";

export default function SupportAgentOtp() {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const loading = useSelector(selectLoading);
  const error = useSelector(selectError);

  const phone =
    location.state?.phone || sessionStorage.getItem(STORAGE_PHONE) || "XXXXXXXXXX";
  const agentId =
    location.state?.agentId || sessionStorage.getItem(STORAGE_AGENT_ID) || null;

  const code = useOtpInput(() => dispatch(clearError()));
  const { setIsValid, canResend } = code;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const otpValue = code.otp.join("");

    if (!agentId) {
      dispatch(setError("Session expired. Please login again."));
      navigate("/support-agent/login", { replace: true });
      return;
    }

    if (otpValue.length !== 6) {
      setIsValid(false);
      return;
    }

    dispatch(clearError());
    dispatch(setLoading(true));
    setIsValid(true);
    setIsSubmitting(true);

    try {
      const res = await supportAgentVerifyOtp({ agentId, otp: otpValue });

      if (res?.success) {
        const accessToken = res.data?.accessToken;
        if (!accessToken) throw new Error("Verification failed");

        dispatch(setToken(accessToken));

        const decoded = jwtDecode(accessToken);
        const role = String(decoded?.role || "").toUpperCase();

        if (role !== "AGENT") {
          throw new Error("This account is not allowed on support agent login.");
        }

        clearOtherPanelSessions(role);
        dispatch(setRole(role));
        navigate("/support-agent/tickets", { replace: true });
      } else {
        setIsValid(false);
        dispatch(setError(res?.message || "Invalid OTP"));
      }
    } catch (err) {
      setIsValid(false);
      dispatch(setError(err?.message || "Verification failed"));
    } finally {
      dispatch(setLoading(false));
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!canResend) return;
    if (!agentId) {
      dispatch(setError("Session expired. Please login again."));
      navigate("/support-agent/login", { replace: true });
      return;
    }

    try {
      dispatch(clearError());
      dispatch(setLoading(true));

      const res = await supportAgentResendOtp({ agentId });

      if (res?.success) {
        code.clearCode();
        code.restartTimer();
      } else {
        dispatch(setError(res?.message || "Failed to resend OTP"));
      }
    } catch (err) {
      dispatch(setError(err?.message || "Failed to resend OTP"));
    } finally {
      dispatch(setLoading(false));
    }
  };

  if (!agentId) return <SignInAgain onBack={() => navigate("/support-agent/login", { replace: true })} />;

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
