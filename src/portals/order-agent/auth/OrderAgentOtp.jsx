import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { jwtDecode } from "jwt-decode";
import { orderAgentResendOtp, orderAgentVerifyOtp } from "../orderAgentApi";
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

const STORAGE_AGENT_ID = "orderAgent_agentId";
const STORAGE_PHONE = "orderAgent_phone";

export default function OrderAgentOtp() {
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
  const { setIsValid, canResend, restartTimer } = code;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const otpValue = code.otp.join("");
    if (otpValue.length !== 6) {
      setIsValid(false);
      return;
    }
    if (!agentId) {
      navigate("/order-agent/login", { replace: true });
      return;
    }

    setIsSubmitting(true);
    dispatch(clearError());
    dispatch(setLoading(true));

    try {
      const res = await orderAgentVerifyOtp({ agentId, otp: otpValue });
      if (res?.success && res.data?.accessToken) {
        const token = res.data.accessToken;
        const role = jwtDecode(token)?.role || "order_agent";
        dispatch(setToken(token));
        dispatch(setRole(String(role).toUpperCase()));
        clearOtherPanelSessions("ORDER_AGENT");
        navigate("/order-agent/orders", { replace: true });
      } else {
        dispatch(setError(res?.message || "Invalid OTP"));
      }
    } catch (err) {
      dispatch(setError(err?.response?.data?.message || err?.message || "Verification failed"));
    } finally {
      setIsSubmitting(false);
      dispatch(setLoading(false));
    }
  };

  const handleResend = async () => {
    if (!canResend || !agentId) return;
    try {
      await orderAgentResendOtp({ agentId });
      code.clearCode();
      restartTimer();
    } catch (err) {
      dispatch(setError(err?.response?.data?.message || "Could not resend OTP"));
    }
  };

  return (
    <OtpScreen code={code} phone={phone} error={error} loading={loading} busy={loading || isSubmitting} onSubmit={handleSubmit} onResend={handleResend} />
  );
}
