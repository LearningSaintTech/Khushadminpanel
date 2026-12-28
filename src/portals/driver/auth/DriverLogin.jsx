import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { driverLogin } from "../driverApi";
import { PhoneScreen } from "../../../shared/auth/PhoneScreen";

const COUNTRY_CODE = "+91";

export default function Login() {
  const navigate = useNavigate();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleContinue = async () => {
    const trimmed = (phoneNumber || "").trim().replace(/\D/g, "");
    if (!trimmed || trimmed.length < 10) {
      setError("Enter a valid 10-digit mobile number");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const data = await driverLogin({
        countryCode: COUNTRY_CODE,
        phoneNumber: trimmed,
      });
      const payload = data?.data ?? data;
      const userId = payload?.userId ?? data?.userId ?? data?.user?._id;
      const id = userId != null ? String(userId) : null;
      if (id) {
        sessionStorage.setItem("driverUserId", id);
        if (rememberMe) sessionStorage.setItem("driverPhone", trimmed);
        navigate("/driver/verify-otp", { state: { userId: id, phone: trimmed } });
      } else {
        setError("Could not send OTP. Please try again.");
      }
    } catch (err) {
      const msg = typeof err === "string" ? err : err?.message || "Something went wrong";
      if (msg.includes("429") || msg.toLowerCase().includes("too many")) {
        setError("Too many attempts. Please wait 5 minutes and try again.");
      } else {
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <PhoneScreen
      title="Driver sign in"
      phone={phoneNumber}
      onPhone={setPhoneNumber}
      onSubmit={handleContinue}
      loading={loading}
      error={error}
    >
      <label className="flex items-center gap-2 text-[13px] text-ink-soft">
        <input type="checkbox" className="accent-brand-600" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} />
        Remember my number
      </label>
    </PhoneScreen>
  );
}
