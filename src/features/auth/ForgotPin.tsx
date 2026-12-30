import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Loader2, Mail, ShieldQuestion } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiEnabled, userMessage } from "@/lib/api";
import { requestPinReset } from "@/api/auth";
import { useLightBrandScope } from "@/lib/theme";
import "./auth.css";

export default function ForgotPin() {
  useLightBrandScope();
  const live = apiEnabled();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A mobile number (no "@") goes to the team for WhatsApp-only parents with no email.
  const isPhone = !email.includes("@") && email.replace(/\D/g, "").length >= 7;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await requestPinReset(email.trim());
      setSent(true);
    } catch (err) {
      // A 404 here means no account matches — the backend's message says so plainly.
      setError(userMessage(err, "Couldn't send the reset link. Please try again."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="theme-light-scope flex min-h-screen items-center justify-center auth-skin px-6 py-10">
      <div className="auth-card w-full max-w-sm p-6 text-center sm:p-8">
        <Logo className="mb-6 justify-center" />

        {!live ? (
          <>
            <span className="auth-icon">
              <ShieldQuestion className="h-6 w-6" />
            </span>
            <h2 className="text-2xl text-foreground">
              Forgot your PIN?
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              This is a demo, so PINs can't be reset here. On the live site you can ask for a reset link on this page.
            </p>
          </>
        ) : sent ? (
          <>
            <span className="auth-icon auth-icon-success">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <h2 className="text-2xl text-foreground">
              {isPhone ? "Request sent" : "Check your email"}
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {isPhone ? (
                <>
                  You'll get a new PIN for <strong className="text-foreground">{email.trim()}</strong>: by email if your
                  account has one, otherwise our team will send it to you on WhatsApp shortly.
                </>
              ) : (
                <>
                  A reset link is on its way to <strong className="text-foreground">{email.trim()}</strong> — it expires in
                  30 minutes and works once.
                </>
              )}
            </p>
          </>
        ) : (
          <>
            <span className="auth-icon">
              <ShieldQuestion className="h-6 w-6" />
            </span>
            <h2 className="text-2xl text-foreground">
              Forgot your PIN?
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Enter the email or mobile number you log in with and we'll help you set a new PIN.
            </p>
            <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3 text-left">
              <div className="grid gap-1.5">
                <Label htmlFor="forgot-email" className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Email or mobile number
                </Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-500" />
                  <Input
                    id="forgot-email"
                    type="text"
                    inputMode="email"
                    required
                    autoFocus
                    className="h-11 pl-9"
                    placeholder="you@example.com or 98765 43210"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              {error && (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {error}
                </p>
              )}
              <Button
                type="submit"
                size="lg"
                disabled={submitting || !email.trim()}
                className="mt-1"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {submitting ? "Sending…" : "Send reset link"}
              </Button>
            </form>
            <p className="mt-4 text-xs text-muted-foreground">
              Staff accounts can also ask an admin to resend credentials directly.
            </p>
          </>
        )}

        <Link
          to="/login"
          className="mt-6 flex items-center justify-center gap-1.5 text-sm font-semibold text-violet-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to login
        </Link>
      </div>
    </div>
  );
}
