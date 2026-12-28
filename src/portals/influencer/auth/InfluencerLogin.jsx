import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PhoneScreen } from "../../../shared/auth/PhoneScreen";
import { loginInfluencer } from "./authApi"; // ✅ import API

export default function Login() {
  const navigate = useNavigate();

  const [phoneNumber, setPhoneNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    const mobile = phoneNumber.replace(/\D/g, "");
    if (mobile.length !== 10) {
      setError("Please enter valid 10 digit mobile number");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await loginInfluencer("+91", mobile);

      navigate("/influencer/verify-otp", { state: { mobile } });

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <PhoneScreen
      title="Influencer sign in"
      phone={phoneNumber}
      onPhone={setPhoneNumber}
      onSubmit={handleSubmit}
      loading={loading}
      error={error}
    />
  );
}
