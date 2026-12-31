import khushLogo from "../assets/images/khush-logo.svg";
import { Button } from "../ui/ui";

/** The layout of every sign-in screen: the Khush logo on black, the form in a white card beside it. On phones the logo sits on top. */
export function AuthCard({ title, subtitle, wide = false, children }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas lg:flex-row">
      <div className="flex shrink-0 items-center justify-center bg-black px-8 py-9 lg:sticky lg:top-0 lg:h-dvh lg:w-[46%] lg:p-12">
        <img src={khushLogo} alt="Khush. Wear your joy." className="w-52 invert sm:w-60 lg:w-full lg:max-w-md" />
      </div>
      <main className="flex min-w-0 flex-1 items-start justify-center px-4 py-8 sm:px-10 sm:py-12 lg:items-center">
        <div className={`w-full rounded-2xl border border-line bg-paper p-6 shadow-card sm:p-10 ${wide ? "max-w-2xl" : "max-w-[480px]"}`}>
          <h1 className="text-[28px] leading-9 font-semibold tracking-tight text-balance text-ink">{title}</h1>
          {subtitle ? <p className="mt-2 text-[15px] leading-6 text-muted">{subtitle}</p> : null}
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}

/** Shown on a code screen opened without a phone number, for example after closing the tab. */
export function SignInAgain({ onBack }) {
  return (
    <AuthCard title="Please sign in again" subtitle="This sign-in has expired.">
      <Button className="h-12! w-full text-[15px]!" onClick={onBack}>Back to sign in</Button>
    </AuthCard>
  );
}
