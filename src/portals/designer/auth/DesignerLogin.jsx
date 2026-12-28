import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { getValidTokenRole } from "../../../shared/auth/authRole";
import { designerApi } from "../designerApi";
import { PhoneScreen } from "../../../shared/auth/PhoneScreen";

const COUNTRY_CODE = "+91";
/** Ops access number — OTP is always sent here; then pick a designer panel. */
const DESIGNER_OPS_PHONE = "9956216407";

export default function DesignerLogin() {
  const navigate = useNavigate();
  const rehydrated = useSelector((state) => state._persist?.rehydrated);
  const reduxToken = useSelector((state) => state.global?.token);
  const [phoneNumber, setPhoneNumber] = useState(DESIGNER_OPS_PHONE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (rehydrated !== true) return;
    const role = getValidTokenRole(reduxToken);
    if (role === "DESIGNER") {
      navigate("/designer/dashboard", { replace: true });
    } else if (role === "DESIGNER_OPS") {
      navigate("/designer/select-panel", { replace: true });
    }
  }, [rehydrated, reduxToken, navigate]);

  const handleContinue = async () => {
    const trimmed = (phoneNumber || "").trim().replace(/\D/g, "").slice(-10);
    if (trimmed !== DESIGNER_OPS_PHONE) {
      setError(`Use access number ${DESIGNER_OPS_PHONE} to open the designer panel.`);
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await designerApi.login({ countryCode: COUNTRY_CODE, phoneNumber: trimmed });
      const payload = res?.data ?? res;
      const userId = payload?.userId;
      if (!userId) throw new Error("Could not send OTP. Please try again.");
      sessionStorage.setItem("designerUserId", String(userId));
      sessionStorage.setItem("designerPhone", DESIGNER_OPS_PHONE);
      sessionStorage.setItem("designerOtpSentTo", String(payload?.otpSentTo || DESIGNER_OPS_PHONE));
      navigate("/designer/verify-otp", {
        state: {
          userId: String(userId),
          phone: DESIGNER_OPS_PHONE,
          otpSentTo: String(payload?.otpSentTo || DESIGNER_OPS_PHONE),
        },
      });
    } catch (err) {
      setError(typeof err === "string" ? err : err?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <PhoneScreen
      title="Designer sign in"
      subtitle="The code goes to the access number. After signing in you choose which designer to open."
      phone={phoneNumber}
      onPhone={setPhoneNumber}
      onSubmit={handleContinue}
      loading={loading}
      error={error}
    />
  );
}
