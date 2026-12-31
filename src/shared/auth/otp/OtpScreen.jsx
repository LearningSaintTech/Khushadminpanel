import { Button } from "../../ui/ui";
import { AuthCard } from "../AuthCard";

/** Second sign-in step: the 6-digit code. `code` comes from useOtpInput; the page decides what verifying and resending do. */
export function OtpScreen({ code, phone, error, loading, busy = loading, onSubmit, onResend }) {
  const { otp, inputs, isValid, resendTimer, canResend, handleChange, handleKeyDown, handlePaste } = code;
  const message = error || (isValid ? "" : "Please enter the 6-digit code");
  return (
    <AuthCard title="Enter the code" subtitle={<>We sent a 6-digit code to <span className="font-medium text-ink">+91 {phone}</span></>}>
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(event);
        }}
      >
        <div className="grid grid-cols-6 gap-2">
          {otp.map((digit, index) => (
            <input
              key={index}
              type="text"
              inputMode="numeric"
              autoComplete={index ? "off" : "one-time-code"}
              aria-label={`Digit ${index + 1}`}
              maxLength={1}
              value={digit}
              ref={(el) => {
                inputs.current[index] = el;
              }}
              onChange={(event) => handleChange(index, event.target.value)}
              onKeyDown={(event) => handleKeyDown(index, event)}
              onPaste={handlePaste}
              disabled={busy}
              className={`h-14 w-full rounded-lg border bg-paper text-center text-xl font-semibold text-ink outline-none focus:ring-2 focus:ring-brand-100 ${
                message ? "border-danger" : "border-line focus:border-brand-500"
              }`}
            />
          ))}
        </div>
        {message ? <p role="alert" className="text-[13px] text-danger">{message}</p> : null}
        <Button type="submit" className="h-11! w-full text-sm!" loading={loading} disabled={busy || otp.join("").length !== 6}>
          {loading ? "Checking…" : "Sign in"}
        </Button>
        <p className="text-center text-[13px] text-muted">
          No code?{" "}
          <button type="button" onClick={onResend} disabled={!canResend || loading} className="font-semibold text-ink hover:underline disabled:font-normal disabled:text-muted disabled:no-underline">
            {canResend ? "Send again" : `Send again in ${resendTimer}s`}
          </button>
        </p>
      </form>
    </AuthCard>
  );
}
