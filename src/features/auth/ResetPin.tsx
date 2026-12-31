import { useRef, useState, type CSSProperties } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { resetPin } from "@/api/auth";
import { useLightBrandScope } from "@/lib/theme";
import { userMessage } from "@/lib/api";
import "./auth.css";

const PIN_LENGTH = 4;

function PinBoxes({
  id,
  label,
  values,
  onChange,
  autoFocus,
}: {
  id: string;
  /** Distinguishes this box's announcement from the other PinBoxes on the same page
   *  (new PIN vs. confirm PIN) — without it, two simultaneous "PIN complete" live
   *  regions would be ambiguous to a screen-reader user. */
  label: string;
  values: string[];
  onChange: (next: string[]) => void;
  autoFocus?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  function setDigit(index: number, raw: string) {
    const digit = raw.replace(/\D/g, "").slice(-1);
    const next = [...values];
    next[index] = digit;
    onChange(next);
    if (digit && index < PIN_LENGTH - 1) refs.current[index + 1]?.focus();
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !values[index] && index > 0) refs.current[index - 1]?.focus();
    // Retyping the digit already there changes nothing, so no change event moves us on.
    else if (e.key === values[index] && index < PIN_LENGTH - 1) {
      e.preventDefault();
      refs.current[index + 1]?.focus();
    }
  }

  const filled = values.filter(Boolean).length;

  return (
    <div>
      <div className="grid grid-cols-4 gap-2.5">
      {values.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          id={`${id}-${i}`}
          // type="text" (not "password") so inputMode="numeric" reliably brings up the
          // numeric keypad on mobile — see Login.tsx's PIN input for the full rationale.
          type="text"
          inputMode="numeric"
          pattern="\d*"
          maxLength={1}
          autoComplete="off"
          autoFocus={autoFocus && i === 0}
          value={digit}
          onChange={(e) => setDigit(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onFocus={(e) => e.target.select()}
          required
          aria-label={`PIN digit ${i + 1} of ${PIN_LENGTH}`}
          style={{ WebkitTextSecurity: "disc" } as CSSProperties}
          className="h-14 w-full rounded-xl border-2 border-input bg-background text-center text-xl font-bold text-foreground transition-colors focus-visible:border-ring focus-visible:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
        />
      ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {filled === PIN_LENGTH ? `${label} complete.` : `${filled} of ${PIN_LENGTH} ${label.toLowerCase()} digits entered.`}
      </p>
    </div>
  );
}

export default function ResetPin() {
  useLightBrandScope();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get("token");

  const [pin, setPin] = useState<string[]>(Array(PIN_LENGTH).fill(""));
  const [confirmPin, setConfirmPin] = useState<string[]>(Array(PIN_LENGTH).fill(""));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const pinValue = pin.join("");
  const confirmValue = confirmPin.join("");
  const canSubmit = pinValue.length === PIN_LENGTH && confirmValue.length === PIN_LENGTH;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !canSubmit) return;
    if (pinValue !== confirmValue) {
      setError("Those two PINs don't match. Type the second one again.");
      setConfirmPin(Array(PIN_LENGTH).fill(""));
      document.getElementById("confirm-pin-0")?.focus();
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await resetPin(token, pinValue);
      setDone(true);
      setTimeout(() => navigate("/login"), 1800);
    } catch (err) {
      setError(userMessage(err, "Couldn't reset your PIN. Please try again."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="theme-light-scope auth-skin flex min-h-screen items-center justify-center px-6 py-10">
      <div className="w-full max-w-sm auth-card p-6 text-center sm:p-8">
        <Logo className="mb-6 justify-center" />

        {!token ? (
          <>
            <span className="auth-icon auth-icon-error">
              <AlertCircle className="h-6 w-6" />
            </span>
            <h2 className="text-2xl text-foreground">
              This link is missing information
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Open the reset link exactly as it arrived in your email, or request a new one.
            </p>
            <Button asChild size="lg" className="mt-6">
              <Link to="/forgot-pin">Request a new link</Link>
            </Button>
          </>
        ) : done ? (
          <>
            <span className="auth-icon auth-icon-success">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <h2 className="text-2xl text-foreground">
              Your PIN is updated
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">Taking you to sign in…</p>
          </>
        ) : (
          <>
            <span className="auth-icon">
              <KeyRound className="h-6 w-6" />
            </span>
            <h2 className="text-2xl text-foreground">
              Set a new PIN
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">Choose a 4-digit PIN you'll use to sign in from now on.</p>

            <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4 text-left">
              <div className="grid gap-1.5">
                <Label htmlFor="new-pin-0" className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  New PIN
                </Label>
                <PinBoxes id="new-pin" label="New PIN" values={pin} onChange={setPin} autoFocus />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="confirm-pin-0" className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Confirm PIN
                </Label>
                <PinBoxes id="confirm-pin" label="Confirm PIN" values={confirmPin} onChange={setConfirmPin} />
              </div>
              {error && (
                <p role="alert" className="text-sm font-medium text-destructive">
                  {error}
                </p>
              )}
              <Button
                type="submit"
                size="lg"
                disabled={submitting || !canSubmit}
                className="mt-1"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Saving…
                  </>
                ) : (
                  "Save new PIN"
                )}
              </Button>
            </form>
          </>
        )}

        {!done && (
          <Link to="/login" className="mt-4 block py-2 text-sm font-semibold text-violet-700 hover:underline">
            Back to login
          </Link>
        )}
      </div>
    </div>
  );
}
