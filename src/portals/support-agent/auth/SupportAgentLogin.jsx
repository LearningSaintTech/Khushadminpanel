import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { getValidTokenRole } from "../../../shared/auth/authRole";
import { setLoading, setError, clearError } from "../../../shared/store/globalSlice";
import { selectLoading, selectError } from "../../../shared/store/globalSelectors";
import { supportAgentLogin } from "../supportAgentApi";
import { PhoneScreen } from "../../../shared/auth/PhoneScreen";

const STORAGE_AGENT_ID = "supportAgent_agentId";
const STORAGE_PHONE = "supportAgent_phone";

export default function SupportAgentLogin() {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isValid, setIsValid] = useState(true);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const rehydrated = useSelector((state) => state._persist?.rehydrated);
  const reduxToken = useSelector((state) => state.global?.token);
  const loading = useSelector(selectLoading);
  const error = useSelector(selectError);

  useEffect(() => {
    if (rehydrated !== true) return;
    if (getValidTokenRole(reduxToken) === "AGENT") {
      navigate("/support-agent/tickets", { replace: true });
    }
  }, [rehydrated, reduxToken, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = phoneNumber.replace(/\D/g, "");

    if (cleaned.length !== 10) {
      setIsValid(false);
      return;
    }

    setIsValid(true);
    dispatch(clearError());
    dispatch(setLoading(true));

    try {
      const res = await supportAgentLogin({ countryCode: "+91", phoneNumber: cleaned });

      if (res?.success) {
        const agentId = res.data?.agentId;
        if (!agentId) {
          dispatch(setError("Could not send OTP. Please try again."));
          return;
        }
        sessionStorage.setItem(STORAGE_AGENT_ID, String(agentId));
        sessionStorage.setItem(STORAGE_PHONE, cleaned);
        navigate("/support-agent/otp", {
          state: {
            phone: cleaned,
            agentId: String(agentId),
          },
        });
      } else {
        dispatch(setError(res?.message || "Could not send OTP. Please try again."));
      }
    } catch (err) {
      dispatch(setError(err?.message || err?.response?.data?.message || "Something went wrong"));
    } finally {
      dispatch(setLoading(false));
    }
  };

  return (
    <PhoneScreen
      title="Support agent sign in"
      phone={phoneNumber}
      onPhone={(value) => {
        setPhoneNumber(value);
        setIsValid(true);
        dispatch(clearError());
      }}
      onSubmit={handleSubmit}
      loading={loading}
      error={isValid ? error : "Enter a valid 10-digit number"}
    />
  );
}
