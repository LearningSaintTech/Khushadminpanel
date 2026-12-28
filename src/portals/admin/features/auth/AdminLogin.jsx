import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import { loginUser } from "./authApi";
import { setLoading, setError, clearError } from "../../../../shared/store/globalSlice";
import { selectLoading, selectError } from "../../../../shared/store/globalSelectors";
import { isLoggingEnabled } from "../../../../shared/lib/logLevel";
import { PhoneScreen } from "../../../../shared/auth/PhoneScreen";

const isDevAuthLog =
  Boolean(import.meta.env?.DEV) || isLoggingEnabled();

export default function Login() {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isValid, setIsValid] = useState(true);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const loading = useSelector(selectLoading);
  const error = useSelector(selectError);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const cleaned = phoneNumber.replace(/\D/g, "");
    if (isDevAuthLog) {
      console.log("[Login] submit", {
        rawLength: phoneNumber.length,
        cleaned,
        cleanedLength: cleaned.length,
      });
    }

    if (cleaned.length !== 10) {
      if (isDevAuthLog) console.warn("[Login] invalid phone length", cleaned.length);
      setIsValid(false);
      return;
    }

    setIsValid(true);
    dispatch(clearError());
    dispatch(setLoading(true));

    try {
      if (isDevAuthLog) console.log("[Login] calling loginUser…");
      const res = await loginUser({
        countryCode: "+91",
        phoneNumber: cleaned,
      });
      if (isDevAuthLog) {
        console.log("[Login] loginUser response", {
          success: res?.success,
          message: res?.message,
          userId: res?.data?.userId,
        });
      }

      if (res?.success) {
        sessionStorage.setItem("admin_userId", res.data.userId);
        sessionStorage.setItem("admin_phone", cleaned);
        if (isDevAuthLog) {
          console.log("[Login] navigating to /admin/otp", {
            userId: res.data.userId,
            phone: cleaned,
          });
        }
        navigate("/admin/otp", {
          state: {
            phone: cleaned,
            userId: res.data.userId,
          },
        });
      } else if (isDevAuthLog) {
        console.warn("[Login] success=false", res);
      }
    } catch (err) {
      console.error("[Login] failed", err);
      dispatch(
        setError(err?.response?.data?.message || err?.message || "Something went wrong"),
      );
    } finally {
      dispatch(setLoading(false));
    }
  };

  return (
    <PhoneScreen
      title="Admin sign in"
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
