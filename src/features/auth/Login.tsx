import { useRef, useState, type CSSProperties } from "react";
import { useLocation, useNavigate, Navigate, Link } from "react-router-dom";
import { AlertCircle, ArrowRight, Loader2, Lock, Mail, Sparkles, Video, CalendarCheck2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ROLE_META, ROLE_ORDER } from "@/lib/roles";
import { useSession } from "@/state/session";
import { useBrand } from "@/lib/branding";
import { useLightBrandScope } from "@/lib/theme";
import { apiEnabled, getAccessToken, userMessage } from "@/lib/api";
import { getRemember, setRemember } from "@/lib/authStorage";
import { login } from "@/api/auth";
import { toFrontendRole } from "@/api/types";
import { safeInternalPath } from "@/lib/utils";
import { isMobileApp, paymentsHidden } from "@/lib/appShell";
import { LanguagePicker, useI18n } from "@/i18n";
import type { Role } from "@/types";
import "./auth.css";

const TRUST_CHIPS = [
  { icon: Video, label: "login.liveClasses" },
  { icon: CalendarCheck2, label: "login.attendance" },
  { icon: Wallet, label: "login.billing" },
];

const COURSE_CARDS = [
  { label: "Junior Readers", image: "/landing/course-junior.webp" },
  { label: "Read & Write", image: "/landing/course-read-write.webp" },
  { label: "Fun with Grammar", image: "/landing/course-grammar.webp" },
];

const PIN_LENGTH = 4;

export default function Login() {
  useLightBrandScope();
  const { t, tl } = useI18n();
  const brand = useBrand();
  const [role, setRole] = useState<Role>("admin");
  const [email, setEmail] = useState(apiEnabled() ? "" : "demo@example.com");
  const [pin, setPin] = useState<string[]>(apiEnabled() ? Array(PIN_LENGTH).fill("") : ["1", "2", "3", "4"]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rememberMe, setRememberMe] = useState(getRemember());
  const {
    role: sessionRole,
    homePath: sessionHomePath,
    setRole: setSessionRole,
    setUserName,
    setPermissions,
    setHomePath,
    setTimeZoneId,
  } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const pinRefs = useRef<(HTMLInputElement | null)[]>([]);
  // Where RequireAuth bounced the visitor from, so login lands them back there.
  // Their portal home stays the fallback; a cross-role path re-bounces harmlessly.
  // Sanitised because both this and the API's defaultRoute are navigate() targets:
  // an off-origin value would turn a successful sign-in into an external redirect.
  const from = safeInternalPath((location.state as { from?: { pathname?: string } } | null)?.from?.pathname);

  // Mirrors RequireAuth's own check: a visitor who's already signed in (valid
  // session role, and a real API token when a backend is configured) shouldn't
  // see the login form again just because they hit /login directly — back
  // button, a stale bookmark, or the portal-select "back to portals" bounce in
  // production. Send them straight to where they already are.
  if (sessionRole && (!apiEnabled() || getAccessToken())) {
    return <Navigate to={sessionHomePath ?? ROLE_META[sessionRole].homePath} replace />;
  }

  function setDigit(index: number, raw: string) {
    const digits = raw.replace(/\D/g, "");
    // More than "old digit + newly typed one" arriving at once means iOS/iPadOS Keychain
    // autofill (or the QuickType bar's suggestion) dropped the whole saved PIN into a single
    // box — it fills the one field marked autoComplete="current-password" and never fires a
    // paste event. Keeping only the last digit here left boxes 2-4 empty, so the required
    // fields blocked submit and repeated tries ran into the lockout: reported as parents
    // "unable to log in through the iPad" while the same account worked on a phone.
    if (digits.length > 2) {
      const spread = digits.slice(0, PIN_LENGTH - index).split("");
      setPin((prev) => {
        const next = [...prev];
        spread.forEach((d, i) => (next[index + i] = d));
        return next;
      });
      pinRefs.current[Math.min(index + spread.length, PIN_LENGTH - 1)]?.focus();
      return;
    }
    const digit = digits.slice(-1);
    setPin((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    if (digit && index < PIN_LENGTH - 1) {
      pinRefs.current[index + 1]?.focus();
    }
  }

  function handlePinKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !pin[index] && index > 0) {
      pinRefs.current[index - 1]?.focus();
    } else if (e.key === pin[index] && index < PIN_LENGTH - 1) {
      // Retyping the digit already there changes nothing, so no change event moves us on.
      e.preventDefault();
      pinRefs.current[index + 1]?.focus();
    }
  }

  function handlePinPaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, PIN_LENGTH).split("");
    if (digits.length === 0) return;
    e.preventDefault();
    setPin((prev) => {
      const next = [...prev];
      digits.forEach((d, i) => (next[i] = d));
      return next;
    });
    pinRefs.current[Math.min(digits.length, PIN_LENGTH - 1)]?.focus();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    // Decided before any session state is written, so setRole/setUserName/etc.
    // below (and setAccessToken inside login()) all land in the right store.
    setRemember(rememberMe);

    // Demo mode: no backend configured, enter as the selected preview role
    if (!apiEnabled()) {
      setSessionRole(role);
      setHomePath(ROLE_META[role].homePath);
      navigate(from ?? ROLE_META[role].homePath);
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const response = await login(email, pin.join(""), rememberMe);
      const frontendRole = toFrontendRole(response.user.role);
      const homePath = safeInternalPath(response.defaultRoute) ?? ROLE_META[frontendRole].homePath;
      setSessionRole(frontendRole);
      setUserName(response.user.fullName);
      setPermissions(response.permissions);
      setHomePath(homePath);
      setTimeZoneId(response.user.timeZoneId);
      navigate(from ?? homePath);
    } catch (err) {
      const message = userMessage(err, t("login.failed"));
      // The API still words this for the old email/mobile sign-in; match the field's own label.
      setError(/^Invalid email\/mobile number or PIN/.test(message) ? "The Student ID, email or PIN is not correct. Please try again." : message);
      // A wrong PIN otherwise just sat there in the boxes — the visitor had to manually
      // clear all 4 digits themselves before they could even start retyping. Clear and
      // refocus the first box so retrying is just "type the PIN again," not "clear, then
      // type again."
      setPin(Array(PIN_LENGTH).fill(""));
      pinRefs.current[0]?.focus();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="theme-light-scope auth-skin min-h-screen lg:grid lg:grid-cols-[1.15fr_1fr]">
      {/* Left — the website's own artwork on its wave backdrop */}
      <div className="hidden flex-col items-center justify-center gap-6 auth-artwork px-10 py-8 lg:flex">
        <div className="text-center">
          <h2 className="mt-2 text-4xl leading-tight text-foreground xl:text-5xl">
            {t("login.headline1")} <span className="ace-hl text-violet-700">{t("login.headline2")}</span>
          </h2>
        </div>

        {/* Sized by viewport height as well, so the panel never forces a scroll on a laptop. */}
        <img
          src="/landing/hero.webp"
          width={718}
          height={618}
          alt={t("login.heroAlt")}
          className="h-auto max-h-[34vh] w-auto max-w-full object-contain"
        />

        <ul className="grid w-full max-w-2xl grid-cols-3 gap-4 [@media(max-height:720px)]:hidden">
          {COURSE_CARDS.map((card) => (
            <li key={card.label} className="overflow-hidden rounded-2xl bg-white shadow-card">
              <img src={card.image} alt="" className="aspect-[360/224] w-full object-cover" />
              <p className="px-2 py-2 text-center text-xs font-bold text-violet-700">{card.label}</p>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap justify-center gap-2.5">
          {TRUST_CHIPS.filter((chip) => !paymentsHidden() || chip.label !== "login.billing").map((chip) => (
            <span key={chip.label} className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-violet-700 shadow-soft">
              <chip.icon className="h-3.5 w-3.5" />
              {t(chip.label)}
            </span>
          ))}
        </div>
        <p className="text-xs font-semibold text-foreground">© 2026 {brand.name}. {t("login.rights")}</p>
      </div>

      {/* Right — sign-in card, floating on the soft purple and yellow page */}
      <div className="relative flex items-center justify-center px-6 pb-12 pt-16">
        <LanguagePicker className="absolute end-4 top-4" />
        <div className="w-full max-w-sm auth-card p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <img src="/logo-icon.png" alt={brand.name} className="h-16 w-16 object-contain" />
            <img src="/landing/hero.webp" alt="" className="mt-2 h-auto max-h-40 w-auto lg:hidden" />
            <h1
              className="mt-2 text-3xl text-foreground sm:text-4xl"
            >
              {t("login.welcome")}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">{t("login.subtitle")}</p>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                {t("login.emailLabel")}
              </Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-500" />
                <Input
                  id="email"
                  type="text"
                  inputMode="email"
                  autoComplete="username"
                  placeholder={t("login.emailPlaceholder")}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 pl-9"
                  required
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pin-0" className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                <Lock className="h-3 w-3" /> {t("login.pin")}
              </Label>
              {/* Digits are entered left to right in every language. */}
              <div dir="ltr" className="flex gap-2.5">
                {pin.map((digit, i) => (
                  <input
                    key={i}
                    ref={(el) => {
                      pinRefs.current[i] = el;
                    }}
                    id={`pin-${i}`}
                    // type="text" (not "password") so inputMode="numeric" reliably brings up
                    // the numeric keypad on mobile — combining password+numeric is a known
                    // Safari/WebView gotcha where the full keyboard shows regardless. Masked
                    // visually instead via -webkit-text-security (Chrome/Edge/Safari; Firefox
                    // falls back to showing the digit — a minor, non-security-critical gap for
                    // a 4-digit login PIN, not a password).
                    type="text"
                    inputMode="numeric"
                    pattern="\d*"
                    // PIN_LENGTH, not 1: WebKit truncates an autofilled value to maxLength
                    // before onChange ever sees it, which would defeat setDigit's spreading
                    // of a whole autofilled PIN. The controlled value still holds one digit.
                    maxLength={PIN_LENGTH}
                    autoComplete={i === 0 ? "current-password" : "off"}
                    value={digit}
                    onChange={(e) => setDigit(i, e.target.value)}
                    onKeyDown={(e) => handlePinKeyDown(i, e)}
                    onFocus={(e) => e.target.select()}
                    onPaste={handlePinPaste}
                    required
                    aria-label={t("login.pinDigit", { n: i + 1, total: PIN_LENGTH })}
                    style={{ WebkitTextSecurity: "disc" } as CSSProperties}
                    className="h-14 w-full rounded-xl border-2 border-input bg-background text-center text-xl font-bold text-foreground transition-colors focus-visible:border-ring focus-visible:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                  />
                ))}
              </div>
              {/* Visually-hidden progress announcement — each digit box only has its own
                  "PIN digit N of 4" label, so a screen-reader user typing has no way to
                  know when all 4 are filled and the form is actually ready to submit. */}
              <p className="sr-only" aria-live="polite">
                {pin.filter(Boolean).length === PIN_LENGTH
                  ? t("login.pinComplete")
                  : t("login.pinProgress", { n: pin.filter(Boolean).length, total: PIN_LENGTH })}
              </p>
            </div>

            {!apiEnabled() && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="portal" className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  <Sparkles className="h-3 w-3 text-violet-600" /> {t("login.previewAs")}
                </Label>
                <Select value={role} onValueChange={(v) => setRole(v as Role)}>
                  <SelectTrigger id="portal" className="h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLE_ORDER.map((r) => (
                      <SelectItem key={r} value={r}>
                        <span className="flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: ROLE_META[r].hex }} />
                          {tl(ROLE_META[r].label)}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-x-3">
              <label className="flex items-center gap-2 py-2 text-sm font-medium text-muted-foreground">
                <Checkbox checked={rememberMe} onCheckedChange={(v) => setRememberMe(v === true)} />
                {t("login.remember")}
              </label>
              <Link to="/forgot-pin" className="py-2 text-sm font-semibold text-violet-700 hover:underline">
                {t("login.forgot")}
              </Link>
            </div>

            <Button
              type="submit"
              size="lg"
              disabled={submitting}
              className="mt-1 w-full"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> {t("login.signingIn")}
                </>
              ) : apiEnabled() ? (
                <>
                  {t("login.signIn")} <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </>
              ) : (
                <>
                  {t("login.signInTo", { role: tl(ROLE_META[role].shortLabel) })}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          {/* The app has no marketing site: its pages show course prices. */}
          {!isMobileApp() && (
            <p className="mt-7 text-center text-sm text-muted-foreground">
              {t("login.newHere")}{" "}
              <Link to="/" className="inline-block py-2 font-semibold text-violet-700 hover:underline">
                {t("login.explore")}
              </Link>
            </p>
          )}

          <nav className="mt-4 flex flex-wrap justify-center gap-x-4 text-xs text-muted-foreground">
            <Link to="/privacy-policy" className="py-2 underline">
              {tl("Privacy policy")}
            </Link>
            <Link to="/delete-account" className="py-2 underline">
              {tl("Delete account")}
            </Link>
          </nav>

          {!apiEnabled() && (
            <p className="mt-6 text-center text-xs text-muted-foreground">
              {t("login.demoNote")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
