import { useEffect, useRef, useState } from "react";

const EMPTY = ["", "", "", "", "", ""];
const RESEND_SECONDS = 30;

/** The six code boxes and the "Resend in 30s" timer. `onEdit` runs whenever the person changes the code. */
export function useOtpInput(onEdit) {
  const [otp, setOtp] = useState(EMPTY);
  const [isValid, setIsValid] = useState(true);
  const [resendTimer, setResendTimer] = useState(RESEND_SECONDS);
  const canResend = resendTimer <= 0;
  const inputs = useRef([]);

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (canResend) return undefined;
    const interval = setInterval(() => setResendTimer((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearInterval(interval);
  }, [canResend]);

  const edit = (next) => {
    setOtp(next);
    setIsValid(true);
    onEdit?.();
  };

  const handleChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const next = [...otp];
    next[index] = value.slice(-1);
    edit(next);
    if (value && index < 5) inputs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) inputs.current[index - 1]?.focus();
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    const next = [...otp];
    [...pasted].forEach((digit, i) => {
      next[i] = digit;
    });
    edit(next);
    inputs.current[Math.min(pasted.length, 5)]?.focus();
  };

  const restartTimer = () => setResendTimer(RESEND_SECONDS);

  const clearCode = () => {
    setOtp(EMPTY);
    inputs.current[0]?.focus();
  };

  return {
    otp, inputs, isValid, setIsValid, resendTimer, canResend,
    handleChange, handleKeyDown, handlePaste, restartTimer, clearCode,
  };
}
