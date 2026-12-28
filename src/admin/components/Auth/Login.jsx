import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import { loginUser } from "../../apis/Authapi";
import { setLoading, setError, clearError } from "../../../redux/GlobalSlice";
import { selectLoading, selectError } from "../../../redux/GlobalSelector";
import { isLoggingEnabled } from "../../../utils/logLevel";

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
    <div className="min-h-screen flex items-center justify-center bg-white p-4">
      <div className="w-full max-w-md">
        <div className="bg-white border border-gray-200 rounded-2xl shadow-xl overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-transparent via-gray-300 to-transparent" />
          <div className="p-8 sm:p-10">
            <div className="text-center mb-9">
              <h1 className="text-4xl font-bold text-gray-900 tracking-tight">
                Welcome Back Admin
              </h1>
              <p className="mt-3 text-gray-600">
                Log in with your phone number
              </p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label
                  htmlFor="phone"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Mobile Number
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <span className="text-gray-500 font-medium">+91</span>
                  </div>
                  <input
                    id="phone"
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => {
                      setPhoneNumber(e.target.value);
                      setIsValid(true);
                      dispatch(clearError());
                    }}
                    placeholder="XXXXXXXXXX"
                    className={`w-full pl-16 pr-5 py-4 bg-white border ${isValid ? "border-gray-300" : "border-red-500"} rounded-xl focus:outline-none transition-all`}
                    maxLength={15}
                    disabled={loading}
                  />
                </div>
                {!isValid && (
                  <p className="mt-2 text-sm text-red-600">
                    Please enter a valid 10-digit number
                  </p>
                )}
                {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
              </div>
              <button
                type="submit"
                disabled={!phoneNumber.trim() || loading}
                className="w-full py-4 px-6 bg-brand-600 text-white rounded-xl hover:bg-brand-700"
              >
                {loading ? "Sending OTP..." : "Send OTP"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
