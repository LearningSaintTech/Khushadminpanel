import { Button, Field, Input } from "../ui/ui";
import { AuthCard } from "./AuthCard";

/** First sign-in step: the phone number. The page decides what sending the code does. */
export function PhoneScreen({ title, subtitle = "Enter your phone number to get a sign-in code.", phone, onPhone, onSubmit, loading, error, children }) {
  return (
    <AuthCard title={title} subtitle={subtitle}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(event);
        }}
      >
        <Field label="Phone number" htmlFor="phone" error={error}>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[13px] text-muted">+91</span>
            <Input
              id="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              autoFocus
              maxLength={15}
              placeholder="10-digit number"
              value={phone}
              invalid={Boolean(error)}
              disabled={loading}
              onChange={(event) => onPhone(event.target.value)}
              style={{ paddingLeft: "3rem" }}
            />
          </div>
        </Field>
        {children}
        <Button type="submit" className="w-full" loading={loading} disabled={!phone.trim()}>
          {loading ? "Sending code…" : "Send code"}
        </Button>
      </form>
    </AuthCard>
  );
}
