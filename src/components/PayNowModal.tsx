import { useEffect, useRef, useState, type ComponentType } from "react";
import { Banknote, CheckCircle2, Clock, CreditCard, ExternalLink, Landmark, ShieldCheck, Smartphone, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { usePolicies } from "@/lib/policies";
import { TERMS_ACCEPT_LABEL, TERMS_PAGE_PATH } from "@/content/terms";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { InlineAlert } from "@/components/InlineAlert";
import { formatCurrency, safeExternalUrl } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { apiEnabled, userMessage } from "@/lib/api";
import { useBrand } from "@/lib/branding";
import { isMobileApp, paymentsHidden } from "@/lib/appShell";
import {
  acceptTerms,
  getPaymentMethods,
  getTermsStatus,
  payInvoice,
  refreshInvoicePayment,
  startInlineCheckout,
  verifyInlineCheckout,
} from "@/api/parentPortal";

/** Success proof Razorpay's checkout hands to the handler callback. */
interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, callback: (response: { error?: { description?: string } }) => void) => void;
    };
  }
}

// checkout.js is loaded once, lazily, the first time a payer picks Razorpay.
let razorpayScript: Promise<void> | null = null;
function loadRazorpayScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  razorpayScript ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => {
      razorpayScript = null;
      reject(new Error("Could not load the secure checkout. Check your connection and try again."));
    };
    document.body.appendChild(script);
  });
  return razorpayScript;
}

interface PayNowModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  amount: number;
  invoiceLabel?: string;
  /** The invoice's currency; rupees when left out. */
  currency?: string;
  /** Real invoice id: enables the live payment flow (checkout link / cash intent) in API mode. */
  invoiceId?: string;
  /** Called after a payment was initiated (cash intent or checkout opened) so the caller can refresh. */
  onInitiated?: () => void;
}

interface PayMethod {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

// Demo-mode methods when no backend is configured (real methods come from Settings → Integrations).
const DEMO_METHODS: PayMethod[] = [
  { id: "upi", label: "UPI", icon: Smartphone },
  { id: "card", label: "Card", icon: CreditCard },
  { id: "netbanking", label: "Net Banking", icon: Landmark },
  { id: "cash", label: "Cash", icon: Banknote },
];

/** Picks an icon for a payment method from its integration key. */
function iconForGateway(key: string): PayMethod["icon"] {
  const k = key.toLowerCase();
  if (k.includes("cash") && !k.includes("cashfree")) return Banknote;
  if (k.includes("upi")) return Smartphone;
  if (k.includes("bank")) return Landmark;
  if (k.includes("razorpay") || k.includes("cashfree") || k.includes("stripe") || k.includes("card")) return CreditCard;
  return Wallet;
}

/** Razorpay took the money but our server hasn't confirmed it yet. */
interface UnconfirmedPayment {
  invoiceId: string;
  orderId: string;
  paymentId: string;
  signature: string;
  amount: number;
  balanceBefore: number;
}

// Kept for the life of the tab, so closing this pop-up or reloading the page doesn't bring
// back a Pay button for money that has already left the parent's account.
const unconfirmedKey = (invoiceId: string) => `trn.unconfirmedPayment.${invoiceId}`;

function readUnconfirmed(invoiceId: string): UnconfirmedPayment | null {
  try {
    return JSON.parse(sessionStorage.getItem(unconfirmedKey(invoiceId)) ?? "null") as UnconfirmedPayment | null;
  } catch {
    return null;
  }
}

function saveUnconfirmed(payment: UnconfirmedPayment) {
  try {
    sessionStorage.setItem(unconfirmedKey(payment.invoiceId), JSON.stringify(payment));
  } catch {
    /* storage unavailable: the open pop-up still holds it */
  }
}

function forgetUnconfirmed(invoiceId: string) {
  try {
    sessionStorage.removeItem(unconfirmedKey(invoiceId));
  } catch {
    /* nothing was stored */
  }
}

const isInlineMethod = (key: string) => key.toLowerCase().includes("razorpay");
const isCashMethod = (key: string) => key.trim().toLowerCase() === "cash";

/**
 * Opens the tab the checkout will load in. Must run inside the click itself: after an await the
 * browser treats it as an unasked-for pop-up. No "noopener" here because that makes window.open
 * return null even when the tab opened; the opener link is cut by hand instead.
 */
function openCheckoutTab(): Window | null {
  const tab = window.open("", "_blank");
  if (!tab) return null;
  tab.opener = null;
  try {
    tab.document.title = "Secure payment";
    tab.document.body.textContent = "Opening the secure payment page…";
  } catch {
    /* only a placeholder */
  }
  return tab;
}

/** Renders nothing inside the mobile app, whatever opened it. */
export function PayNowModal(props: PayNowModalProps) {
  return paymentsHidden() ? null : <PayNowDialog {...props} />;
}

function PayNowDialog({ open, onOpenChange, amount, invoiceLabel, invoiceId, onInitiated, currency }: PayNowModalProps) {
  const money = (value: number) => formatCurrency(value, currency);
  const brand = useBrand();
  const policies = usePolicies();
  // Terms & Conditions are asked once, at the parent's first payment, and never again (client
  // decision). Until the API says otherwise the checkbox is required, so a failed status lookup
  // fails safe. Only enforced against a live payment: the demo checkout takes no real money.
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsRequired, setTermsRequired] = useState(true);
  const [methods, setMethods] = useState<PayMethod[]>(DEMO_METHODS);
  const [method, setMethod] = useState<string>(DEMO_METHODS[0].id);
  const [status, setStatus] = useState<"idle" | "processing" | "success" | "redirect" | "cash" | "inline">("idle");
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyNote, setVerifyNote] = useState<string | null>(null);
  const [checkoutUrl, setCheckoutUrl] = useState<string | null>(null);
  const [popupBlocked, setPopupBlocked] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState<UnconfirmedPayment | null>(null);
  // State only disables the button on the next render; this stops a second click before that.
  const payInFlight = useRef(false);
  // Which invoice is on screen, so a slow check for one never reports success on another.
  const shownInvoice = useRef<string | undefined>(undefined);
  const liveFlow = apiEnabled() && !!invoiceId;
  // Installment payers can pay any part of the balance. Blank / full balance = pay it all.
  const [customAmount, setCustomAmount] = useState("");
  const parsedCustom = customAmount.trim() === "" ? null : Number(customAmount);
  const customInvalid = parsedCustom !== null && (!Number.isFinite(parsedCustom) || parsedCustom < 1 || parsedCustom > amount);
  const payAmount = parsedCustom !== null && !customInvalid ? parsedCustom : amount;
  // Only sent when it differs from the full balance, so a full payment behaves exactly as before.
  const requestedAmount = payAmount < amount ? payAmount : undefined;
  // Captured when Pay is pressed: the caller reloads its invoices once a payment starts, which
  // changes `amount` (the balance) under us — the confirmation must describe THIS payment, and
  // "did it go through?" must compare against the balance as it was before it.
  const [paying, setPaying] = useState<{ amount: number; balanceBefore: number } | null>(null);
  const paidAmount = paying?.amount ?? payAmount;
  const remainingAfter = paying ? Math.max(0, paying.balanceBefore - paying.amount) : 0;

  // Load enabled payment gateways (+ Cash) each time the popup opens.
  useEffect(() => {
    if (!open) return;
    setCustomAmount("");
    setTermsAccepted(false);
    if (!apiEnabled()) return;
    let cancelled = false;
    getTermsStatus()
      .then((s) => !cancelled && setTermsRequired(s.required))
      .catch(() => !cancelled && setTermsRequired(true));
    getPaymentMethods()
      .then((gateways) => {
        if (cancelled) return;
        // Every enabled payment method (gateways + Cash) is served from Settings → Integrations.
        const list: PayMethod[] = gateways.map((g) => ({ id: g.key, label: g.name, icon: iconForGateway(g.key) }));
        setMethods(list);
        setMethod(list[0]?.id ?? "");
      })
      .catch(() => {
        if (!cancelled) setMethods([]);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    shownInvoice.current = open ? invoiceId : undefined;
    if (!open || !liveFlow) return;
    const waiting = readUnconfirmed(invoiceId!);
    setUnconfirmed(waiting);
    if (waiting) void confirmPayment(waiting);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, invoiceId]);

  async function handlePay() {
    if (payInFlight.current) return;
    payInFlight.current = true;
    try {
      await startPayment();
    } finally {
      payInFlight.current = false;
    }
  }

  async function startPayment() {
    const waiting = liveFlow ? readUnconfirmed(invoiceId!) : null;
    if (waiting) {
      setUnconfirmed(waiting);
      return;
    }
    const needsTerms = liveFlow && termsRequired;
    if (needsTerms && !termsAccepted) {
      setError("Please accept the Terms & Conditions to continue.");
      return;
    }
    if (customInvalid) {
      setError(`Enter an amount between ${money(1)} and ${money(amount)}.`);
      return;
    }
    setError(null);
    setCheckoutUrl(null);
    setPopupBlocked(false);
    setPaying({ amount: payAmount, balanceBefore: amount });
    setStatus("processing");

    // The mobile app has no tabs: it hands the finished link to the phone's browser instead.
    const usesTab = liveFlow && !isInlineMethod(method) && !isCashMethod(method) && !isMobileApp();
    const tab = usesTab ? openCheckoutTab() : null;

    // First payment: record the acceptance before any money moves, so it is never asked again.
    if (needsTerms) {
      try {
        await acceptTerms();
        setTermsRequired(false);
      } catch (err) {
        tab?.close();
        setStatus("idle");
        setError(userMessage(err, "Couldn't record your acceptance of the Terms & Conditions. Please try again."));
        return;
      }
    }

    if (!liveFlow) {
      // Demo checkout: simulated success only when no backend/invoice is wired.
      setTimeout(() => setStatus("success"), 1200);
      return;
    }

    // Razorpay pays in an in-page popup (no redirect); everything else keeps the
    // checkout-link / cash-intent flow.
    if (isInlineMethod(method)) {
      await payInline();
      return;
    }

    await payViaLinkOrCash(tab);
  }

  async function payViaLinkOrCash(tab: Window | null) {
    let tabInUse = false;
    try {
      const result = await payInvoice(invoiceId!, method, requestedAmount);
      // Chosen gateway can't start a checkout (turned off / missing keys) → keep the payer on
      // the form with the actionable reason so they can pick another method.
      if (result.mode === "unavailable") {
        setStatus("idle");
        setError(result.message ?? "This payment method is not available right now.");
        return;
      }
      setResultMessage(result.message);
      // The checkout link is opened/rendered as-is: only ever follow a plain http(s)
      // address, so a bad gateway config can't hand back a "javascript:" URL that would
      // run in this origin (and reach the payer's token) when they click through.
      const url = result.mode === "redirect" ? safeExternalUrl(result.url) : null;
      if (result.mode === "redirect" && !url) {
        setStatus("idle");
        setError("The payment gateway returned an invalid checkout link. Please try another method.");
        return;
      }
      if (url) {
        if (tab) {
          tab.location.replace(url);
          tabInUse = true;
        } else if (isMobileApp()) {
          window.open(url, "_blank");
        } else {
          setPopupBlocked(true);
        }
        // Blocked or not, a checkout now exists: show its link and "verify", never a second Pay
        // button that would start another one.
        setCheckoutUrl(url);
        setStatus("redirect");
      } else {
        setStatus("cash");
      }
      onInitiated?.();
    } catch (e) {
      setStatus("idle");
      setError(userMessage(e, "Could not start the payment. Please try again."));
    } finally {
      if (!tabInUse) tab?.close();
    }
  }

  /** In-page Razorpay popup: order → checkout.js → server-verified settlement, no redirect. */
  async function payInline() {
    try {
      const checkout = await startInlineCheckout(invoiceId!, method, requestedAmount);
      if (checkout.mode === "unavailable") {
        setStatus("idle");
        setError(checkout.message ?? "This payment method is not available right now.");
        return;
      }

      await loadRazorpayScript();
      onInitiated?.();
      setStatus("inline");

      let paid = false;
      let lastFailure: string | null = null;
      const razorpay = new window.Razorpay!({
        key: checkout.keyId,
        order_id: checkout.orderId,
        amount: checkout.amount,
        currency: checkout.currency,
        name: checkout.displayName ?? brand.name,
        description: checkout.description ?? invoiceLabel,
        prefill: {
          name: checkout.prefillName ?? undefined,
          email: checkout.prefillEmail ?? undefined,
          contact: checkout.prefillContact ?? undefined,
        },
        theme: { color: "#57B33B" },
        handler: (response: RazorpaySuccessResponse) => {
          paid = true;
          void settleInline(response);
        },
        modal: {
          ondismiss: () => {
            if (paid) return;
            setStatus((current) => (current === "inline" ? "idle" : current));
            setError(
              `${lastFailure ? `${lastFailure} ` : ""}Checkout was closed before the payment finished. If you did complete it, the invoice will update automatically within the hour.`
            );
          },
        },
      });
      razorpay.on("payment.failed", (response) => {
        // Razorpay keeps its window open for another try, so stay on the inline step: a Pay
        // button here would start a second checkout beside it.
        lastFailure = response.error?.description ?? "The last payment attempt failed.";
        setError(lastFailure);
      });
      razorpay.open();
    } catch (e) {
      setStatus("idle");
      setError(userMessage(e, "Could not start the payment. Please try again."));
    }
  }

  /** Razorpay has taken the money: from here on, never offer Pay again until it is confirmed. */
  async function settleInline(response: RazorpaySuccessResponse) {
    const payment: UnconfirmedPayment = {
      invoiceId: invoiceId!,
      orderId: response.razorpay_order_id,
      paymentId: response.razorpay_payment_id,
      signature: response.razorpay_signature,
      amount: payAmount,
      balanceBefore: amount,
    };
    saveUnconfirmed(payment);
    setUnconfirmed(payment);
    setError(null);
    setStatus("idle");
    await confirmPayment(payment);
  }

  /** Server-side check of the success proof (safe to repeat), then a direct look at the gateway. */
  async function confirmPayment(payment: UnconfirmedPayment) {
    setVerifying(true);
    setVerifyNote(null);
    let settled = false;
    try {
      await verifyInlineCheckout(payment.invoiceId, {
        orderId: payment.orderId,
        paymentId: payment.paymentId,
        signature: payment.signature,
      });
      settled = true;
    } catch {
      settled = await refreshInvoicePayment(payment.invoiceId)
        .then((invoice) => isSettled(invoice, payment.balanceBefore))
        .catch(() => false);
    }
    setVerifying(false);
    if (settled) forgetUnconfirmed(payment.invoiceId);
    if (shownInvoice.current === payment.invoiceId) {
      if (settled) {
        setPaying({ amount: payment.amount, balanceBefore: payment.balanceBefore });
        setUnconfirmed(null);
        setStatus("success");
      } else {
        setVerifyNote("Not confirmed yet. Wait a minute, then check again.");
      }
    }
    if (settled) onInitiated?.();
  }

  // An installment leaves the invoice PartiallyPaid, not Paid — it went through when the
  // balance dropped below what it was before the payment started.
  function isSettled(invoice: { status: string; amount: number; amountPaid: number }, balanceBefore: number) {
    return invoice.status === "Paid" || invoice.amount - invoice.amountPaid < balanceBefore - 0.005;
  }

  // Verify with the gateway whether the checkout completed (webhook-independent), and flip
  // the invoice to paid if so. Returns true when confirmed paid.
  async function verifyPayment(silent = false): Promise<boolean> {
    if (!liveFlow) return false;
    if (!silent) setVerifyNote(null);
    setVerifying(true);
    try {
      const invoice = await refreshInvoicePayment(invoiceId!);
      if (isSettled(invoice, paying?.balanceBefore ?? amount)) {
        if (shownInvoice.current === invoiceId) setStatus("success");
        onInitiated?.();
        return true;
      }
      if (!silent) {
        setVerifyNote("We haven't received this payment yet. If you've just paid, wait a moment and try again.");
      }
      return false;
    } catch {
      if (!silent) setVerifyNote("Couldn't check the payment status. Please try again.");
      return false;
    } finally {
      setVerifying(false);
    }
  }

  // When the payer returns to this tab after the gateway page, auto-check once.
  useEffect(() => {
    if (status !== "redirect") return;
    function onFocus() {
      void verifyPayment(true);
    }
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // Closing mid-request or behind the Razorpay window would allow a second checkout.
  const closeLocked = status === "processing" || status === "inline";

  function handleClose(next: boolean) {
    if (!next && closeLocked) return;
    onOpenChange(next);
    if (!next) {
      setTimeout(() => {
        setStatus("idle");
        setResultMessage(null);
        setError(null);
        setVerifyNote(null);
        setPaying(null);
        setCheckoutUrl(null);
        setPopupBlocked(false);
      }, 200);
    }
  }

  return (
    // While the Razorpay popup is on screen, our dialog must not be modal — Radix's
    // focus trap would keep yanking focus out of the gateway's iframe (card fields
    // couldn't be typed into). It becomes modal again the moment the popup closes.
    <Dialog open={open} onOpenChange={handleClose} modal={status !== "inline"}>
      <DialogContent
        className="max-w-md"
        showCloseButton={!closeLocked}
        // While the Razorpay popup is up, our dialog must survive Escape/outside clicks —
        // otherwise the success confirmation after payment has nowhere to appear. The
        // popup handles its own dismissal and hands control back via ondismiss.
        onEscapeKeyDown={(e) => {
          if (status === "inline") e.preventDefault();
        }}
        onInteractOutside={(e) => {
          if (status === "inline") e.preventDefault();
        }}
      >
        {status === "inline" ? (
          <div className="flex flex-col items-center py-4 text-center">
            <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/15 text-primary">
              <ShieldCheck className="h-8 w-8" />
            </span>
            {/* DialogTitle (not a bare h3): Radix points the dialog's aria-labelledby at
                whichever DialogTitle is rendered, so each of this modal's post-action
                states needs its own — a plain heading here left the dialog with no
                accessible name for a screen-reader user once past the initial "Pay Now" step. */}
            <DialogTitle className="text-lg font-bold">Complete your payment</DialogTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Finish the payment in the secure Razorpay window. Your invoice updates here the moment it succeeds.
            </p>
            {error && (
              <InlineAlert variant="warning" className="mt-3 text-left">
                {error} You can try again in the Razorpay window, or close it.
              </InlineAlert>
            )}
          </div>
        ) : status === "success" ? (
          // role="status" on the whole block: this replaces the "Pay ₹X" button's entire
          // surrounding content in one swap — the button a screen-reader user just activated
          // is gone, and without this, nothing tells them real money just moved.
          <div className="flex flex-col items-center py-4 text-center" role="status">
            <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-success/15 text-success">
              <CheckCircle2 className="h-8 w-8" />
            </span>
            <DialogTitle className="text-lg font-bold">Payment successful</DialogTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              {remainingAfter > 0.005
                ? `${money(paidAmount)} received${invoiceLabel ? ` for ${invoiceLabel}` : ""}. Remaining balance: ${money(remainingAfter)} — pay it any time with Pay Now. A receipt has been sent to your email.`
                : `${money(paidAmount)} received${invoiceLabel ? ` for ${invoiceLabel}` : ""}. A receipt has been sent to your email and access has been restored.`}
            </p>
            <Button className="mt-6 w-full" onClick={() => handleClose(false)}>
              Done
            </Button>
          </div>
        ) : unconfirmed ? (
          <div className="flex flex-col items-center py-4 text-center" role="status">
            <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/15 text-primary">
              <Clock className="h-8 w-8" />
            </span>
            <DialogTitle className="text-lg font-bold">Payment received, confirming</DialogTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Razorpay has taken your payment of {money(unconfirmed.amount)}. We're still confirming it on our side. Please
              don't pay again: your invoice also updates automatically, usually within the hour.
            </p>
            <p className="mt-3 text-xs text-muted-foreground">
              Payment reference: <span className="select-all break-all font-mono font-semibold text-foreground">{unconfirmed.paymentId}</span>
            </p>
            {verifyNote && (
              <InlineAlert variant="warning" className="mt-3">
                {verifyNote}
              </InlineAlert>
            )}
            <div className="mt-6 flex w-full flex-col gap-2">
              <Button className="w-full" onClick={() => confirmPayment(unconfirmed)} disabled={verifying}>
                {verifying ? "Checking…" : "Check again"}
              </Button>
              <Button variant="outline" className="w-full" onClick={() => handleClose(false)}>
                Close
              </Button>
            </div>
          </div>
        ) : status === "redirect" || status === "cash" ? (
          <div className="flex flex-col items-center py-4 text-center" role="status">
            <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/15 text-primary">
              {status === "redirect" ? <ExternalLink className="h-8 w-8" /> : <Banknote className="h-8 w-8" />}
            </span>
            <DialogTitle className="text-lg font-bold">{status === "redirect" ? "Complete your payment" : "Cash payment noted"}</DialogTitle>
            <p className="mt-1 text-sm text-muted-foreground">{resultMessage}</p>
            {status === "redirect" && popupBlocked && (
              <InlineAlert variant="warning" className="mt-3 text-left">
                Your browser blocked the payment window. Use the link below to open it.
              </InlineAlert>
            )}
            {status === "redirect" && checkoutUrl && (
              <p className="mt-3 text-sm text-muted-foreground">
                {!popupBlocked && "Payment page not showing? "}
                <a
                  href={checkoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-primary underline underline-offset-2 hover:no-underline"
                >
                  Open payment page →
                </a>
              </p>
            )}
            {status === "redirect" && (
              <p className="mt-2 text-xs text-muted-foreground">
                Paid in the checkout tab? Come back here and confirm — your invoice updates right away.
              </p>
            )}
            {verifyNote && (
              // Was a bare text-warning paragraph — the raw --warning token is meant to
              // pair with warning-foreground as a tint background, not stand alone as
              // foreground text; on its own it only cleared ~2.1:1 against the dialog's
              // white surface, far under WCAG AA's 4.5:1. InlineAlert's warning variant
              // already uses the correct, verified-accessible pairing.
              <InlineAlert variant="warning" className="mt-3">
                {verifyNote}
              </InlineAlert>
            )}
            {status === "redirect" ? (
              <div className="mt-6 flex w-full flex-col gap-2">
                <Button className="w-full" onClick={() => verifyPayment(false)} disabled={verifying}>
                  {verifying ? "Checking…" : "I've paid — verify now"}
                </Button>
                <Button variant="outline" className="w-full" onClick={() => handleClose(false)}>
                  Close
                </Button>
              </div>
            ) : (
              <Button className="mt-6 w-full" onClick={() => handleClose(false)}>
                Done
              </Button>
            )}
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Pay Now</DialogTitle>
              <DialogDescription>{invoiceLabel ?? "Complete your pending fee payment securely."}</DialogDescription>
            </DialogHeader>
            <div className="rounded-xl bg-muted/50 p-4">
              <p className="text-xs font-medium text-muted-foreground">Amount due</p>
              <p className="text-2xl font-bold tracking-tight">{money(amount)}</p>
            </div>
            {liveFlow && amount > 1 && (
              <div>
                <label htmlFor="pay-amount" className="mb-1.5 block text-xs font-medium text-muted-foreground">
                  Amount to pay now (paying in installments? enter any amount up to the balance)
                </label>
                <Input
                  id="pay-amount"
                  type="number"
                  inputMode="decimal"
                  min={1}
                  max={amount}
                  step="any"
                  placeholder={String(amount)}
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  aria-invalid={customInvalid}
                />
                {customInvalid ? (
                  <p className="mt-1 text-xs font-medium text-destructive">
                    Enter an amount between {money(1)} and {money(amount)}.
                  </p>
                ) : (
                  requestedAmount !== undefined && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Remaining after this payment: {money(amount - payAmount)}
                    </p>
                  )
                )}
              </div>
            )}
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">Choose a payment method</p>
              {methods.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">
                  No payment methods are enabled yet. An admin can turn on a gateway or Cash in Settings → Integrations.
                </p>
              ) : (
              <div className="grid grid-cols-3 gap-2">
                {methods.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMethod(m.id)}
                    aria-pressed={method === m.id}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-lg border px-2 py-3 text-center text-xs font-semibold transition-colors",
                      method === m.id ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted/50"
                    )}
                  >
                    <m.icon className="h-[18px] w-[18px]" />
                    <span className="line-clamp-1">{m.label}</span>
                  </button>
                ))}
              </div>
              )}
            </div>
            {error && (
              <p role="alert" className="text-sm font-medium text-destructive">
                {error}
              </p>
            )}
            {liveFlow && termsRequired && (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border p-3 text-sm text-foreground">
                <Checkbox
                  checked={termsAccepted}
                  onCheckedChange={(v) => setTermsAccepted(v === true)}
                  aria-label={TERMS_ACCEPT_LABEL}
                  className="mt-0.5"
                />
                <span>
                  {TERMS_ACCEPT_LABEL}{" "}
                  {/* The admin's own link if set, else the in-portal page with the full text. */}
                  <a
                    href={(policies.termsUrl && safeExternalUrl(policies.termsUrl)) || TERMS_PAGE_PATH}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-primary underline underline-offset-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Read them here
                  </a>
                </span>
              </label>
            )}
            {liveFlow && termsRequired && policies.termsText && (
              <div className="max-h-28 overflow-y-auto whitespace-pre-line rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
                {policies.termsText}
              </div>
            )}
            <Button
              className="w-full"
              onClick={handlePay}
              disabled={status === "processing" || !method || customInvalid || (liveFlow && termsRequired && !termsAccepted)}
            >
              {status === "processing" ? "Processing…" : `Pay ${money(payAmount)}`}
            </Button>
            <p className="text-center text-[11px] text-muted-foreground">
              {liveFlow ? "Secured, encrypted payment via the centre's payment gateway." : "Secured, encrypted payment · This is a demo checkout."}
            </p>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
