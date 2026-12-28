import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { subadminApi } from "../subadminApi";
import { PhoneScreen } from "../../../shared/auth/PhoneScreen";

const COUNTRY_CODE = "+91";

export default function SubadminLogin() {
  const navigate = useNavigate();
  const [phoneNumber, setPhoneNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleContinue = async () => {
    const trimmed = (phoneNumber || "").trim().replace(/\D/g, "");
    if (!trimmed || trimmed.length !== 10) {
      setError("Enter a valid 10-digit mobile number");
      return;
    }

    setError("");
    setLoading(true);
    try {
      const res = await subadminApi.login({
        countryCode: COUNTRY_CODE,
        phoneNumber: trimmed,
      });
      const payload = res?.data ?? res;
      const userId = payload?.userId;
      if (!userId) throw new Error("Could not send OTP. Please try again.");

      sessionStorage.setItem("subadminUserId", String(userId));
      sessionStorage.setItem("subadminPhone", trimmed);
      navigate("/subadmin/verify-otp", { state: { userId: String(userId), phone: trimmed } });
    } catch (err) {
      const msg = typeof err === "string" ? err : err?.message || "Something went wrong";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PhoneScreen
      title="Sub-admin sign in"
      phone={phoneNumber}
      onPhone={setPhoneNumber}
      onSubmit={handleContinue}
      loading={loading}
      error={error}
    />
  );
}
