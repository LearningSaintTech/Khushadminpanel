import { Button, Field, Input } from "../ui/ui";
import { AuthCard } from "./AuthCard";

/** First sign-in step: the phone number. The page decides what sending the code does. */
export function PhoneScreen({ title, subtitle = "Enter your phone number to get a sign-in code.", phone, onPhone, onSubmit, loading, error, children }) {
  return (
    <AuthCard title={title} subtitle={subtitle}>
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(event);
        }}
      >
        <Field label={<span className="mb-1 inline-block text-sm">Phone number</span>} htmlFor="phone" error={error}>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-px left-px flex w-16 items-center justify-center rounded-l-[7px] border-r border-line bg-sunken text-base text-ink-soft">+91</span>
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
              className="h-12! text-base! tracking-wide placeholder:tracking-normal"
              style={{ paddingLeft: "5rem" }}
            />
          </div>
        </Field>
        {children}
        <Button type="submit" className="h-12! w-full text-[15px]!" loading={loading}>
          {loading ? "Sending code…" : "Send code"}
        </Button>
      </form>
    </AuthCard>
  );
}
