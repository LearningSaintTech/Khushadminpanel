import { KhushMark } from "../panel/PanelSidebar";
import { Button } from "../ui/ui";

/** The white card every sign-in screen sits in. */
export function AuthCard({ title, subtitle, wide = false, children }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-canvas p-4">
      <div className="flex items-center gap-2.5">
        <KhushMark size={36} />
        <span className="text-lg font-semibold tracking-tight text-ink">Khush</span>
      </div>
      <div className={`w-full rounded-xl border border-line bg-paper p-6 shadow-card ${wide ? "max-w-2xl" : "max-w-sm"}`}>
        <h1 className="text-lg font-semibold tracking-tight text-ink">{title}</h1>
        {subtitle ? <p className="mt-1 text-[13px] leading-5 text-muted">{subtitle}</p> : null}
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}

/** Shown on a code screen opened without a phone number, for example after closing the tab. */
export function SignInAgain({ onBack }) {
  return (
    <AuthCard title="Please sign in again" subtitle="This sign-in has expired.">
      <Button className="w-full" onClick={onBack}>Back to sign in</Button>
    </AuthCard>
  );
}
