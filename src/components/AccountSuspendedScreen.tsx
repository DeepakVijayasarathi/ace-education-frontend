import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Lock, LogOut, ReceiptText, RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ErrorState";
import { InlineAlert } from "@/components/InlineAlert";
import { PayNowModal } from "@/components/PayNowModal";
import { TERMS_EMAILS } from "@/content/terms";
import { getViewAs } from "@/lib/authStorage";
import { exitViewAs } from "@/lib/viewAs";
import { useSession } from "@/state/session";
import { paymentsHidden } from "@/lib/appShell";
import { useToast } from "@/hooks/use-toast";
import { useBrand } from "@/lib/branding";
import { useApiData } from "@/api/hooks";
import { toFrontendInvoice } from "@/api/billing";
import { getParentDashboard, getParentInvoices, refreshInvoicePayment, type ApiParentDashboard } from "@/api/parentPortal";
import { formatCurrency, invoiceBalance, setVisibleInterval } from "@/lib/utils";
import type { Invoice } from "@/types";

const POLL_MS = 30_000;

interface UnlockTarget {
  childName: string;
  invoice: Invoice;
}

/**
 * Full-screen block shown in place of the entire Parent/Student portal shell while the
 * relevant scope is fee-suspended — see AppShell.tsx's role==="parent"/"student" check,
 * which only reaches this when there's genuinely nothing else to show (every child
 * suspended for a parent, or the one previewed child for a student), never for a parent
 * with even one unaffected sibling — those instead see the normal dashboard with a
 * per-child restriction (ParentDashboard.tsx), not a blanket lockout. On modal close this
 * re-fetches so the block clears the moment payment settles server-side
 * (ApplyPaymentToInvoiceAsync auto-lifts the matching suspension), no reload/re-login needed.
 */
export function AccountSuspendedScreen({ childId, onRecheck }: { childId?: string; onRecheck: () => void }) {
  const { toast } = useToast();
  const brand = useBrand();
  const navigate = useNavigate();
  const { logout } = useSession();
  const { data: dashboard, loading: dashboardLoading, error: dashboardError, reload: reloadDashboard } = useApiData<ApiParentDashboard | null>(
    () => getParentDashboard(),
    null
  );
  // null until the first load finishes, so "still loading" never reads as "no invoice".
  const { data: loadedInvoices, loading: invoicesLoading, error: invoicesError, reload: reloadInvoices } = useApiData<Invoice[] | null>(
    () => getParentInvoices().then((items) => items.map(toFrontendInvoice)),
    null
  );
  const invoices = loadedInvoices ?? [];
  const loadError = dashboardError ?? invoicesError;
  const firstLoad = !loadError && (!dashboard || !loadedInvoices);
  const [payTarget, setPayTarget] = useState<UnlockTarget | null>(null);
  const [asking, setAsking] = useState(false);
  const [askedOnce, setAskedOnce] = useState(false);
  const checking = asking || (askedOnce && (dashboardLoading || invoicesLoading));

  const recheck = useCallback(() => {
    reloadInvoices();
    reloadDashboard();
    onRecheck();
  }, [reloadInvoices, reloadDashboard, onRecheck]);

  // Paused while the payment pop-up is open: an unlock would remove this screen, and the
  // pop-up with it, in the middle of a payment. Closing the pop-up checks anyway.
  const paying = payTarget !== null;
  useEffect(() => {
    if (paying) return;
    const timer = setVisibleInterval(recheck, POLL_MS);
    return () => clearInterval(timer);
  }, [paying, recheck]);

  // ApplyPaymentToInvoiceAsync only lifts a suspension once its OWN specific invoice is paid
  // in full AND nothing else in that same scope is overdue — a child's suspendedInvoiceId
  // (from the dashboard, the same field the suspension is keyed on) is the only correct
  // target to pay. Per-child, not a single account total: each affected child gets its own
  // row/invoice/button, since a family-level invoice and a child-specific one don't merge.
  const suspendedChildren = childId
    ? dashboard?.children.filter((c) => c.childId === childId) ?? []
    : dashboard?.children.filter((c) => c.isSuspended) ?? [];

  const targets: UnlockTarget[] = suspendedChildren
    .map((c) => {
      const invoice =
        (c.suspendedInvoiceId && invoices.find((i) => i.apiId === c.suspendedInvoiceId)) ||
        invoices.find((i) => i.childId === c.childId && i.status === "overdue");
      return invoice ? { childName: c.name, invoice } : null;
    })
    .filter((t): t is UnlockTarget => t !== null)
    // Two children blocked by the same family-level invoice shouldn't render as two rows.
    .filter((t, i, arr) => arr.findIndex((o) => o.invoice.id === t.invoice.id) === i);

  const isSingleChild = !!childId;
  const scopeLabel = isSingleChild ? suspendedChildren[0]?.name ?? "this child" : "your account";

  function handleModalClose(open: boolean) {
    if (!open) {
      setPayTarget(null);
      // A cash "Pay Now" only creates a Pending intent (still needs staff confirmation), so
      // this may re-check and still find the account suspended — that's correct, not a bug.
      recheck();
      toast({ variant: "success", title: "Checking payment status…", description: "This unlocks automatically as soon as your payment is confirmed." });
    }
  }

  async function handleCheckAgain() {
    setAsking(true);
    // Also asks the payment gateway, for a payment whose confirmation hasn't reached us yet.
    await Promise.allSettled(targets.map((t) => t.invoice.apiId && refreshInvoicePayment(t.invoice.apiId)));
    recheck();
    setAskedOnce(true);
    setAsking(false);
  }

  function handleLogout() {
    // A read-only "view as parent" tab closes instead of logging anyone out.
    if (getViewAs()) {
      void exitViewAs();
      return;
    }
    logout();
    navigate("/login");
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background p-6">
      <Card className="w-full max-w-md p-8 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <Lock className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-xl font-bold text-foreground">
          {isSingleChild ? `${scopeLabel}'s access is on hold` : "Account Suspended"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Access to {brand.name || "your"} classes, worksheets and recordings is on hold for {isSingleChild ? scopeLabel : "every child on the account"}
          {paymentsHidden() ? ". Please contact ACE Education (I)." : ` because of an unpaid fee. Pay ${targets.length > 1 ? "the invoices" : "the invoice"} below to unlock instantly.`}
        </p>

        {!paymentsHidden() && (
        <div className="mt-6 flex flex-col gap-3 text-left">
          {targets.length === 0 && loadError && (
            <ErrorState className="py-8" title="Couldn't load your invoice" description={loadError} onRetry={recheck} />
          )}
          {targets.length === 0 && firstLoad && (
            <p role="status" className="flex items-center justify-center gap-2 p-4 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading your invoice…
            </p>
          )}
          {targets.length === 0 && !loadError && !firstLoad && (
            <div className="rounded-xl border border-border bg-muted/30 p-4">
              <p className="text-sm text-muted-foreground">Couldn't find the specific invoice yet — this page will update automatically once it's ready.</p>
            </div>
          )}
          {targets.map((t) => (
            <div key={t.invoice.id} className="rounded-xl border border-border bg-muted/30 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <ReceiptText className="h-3.5 w-3.5" /> {targets.length > 1 ? t.childName : "Overdue — pay to unlock"}
                </div>
              </div>
              <p className="mt-1 text-2xl font-bold text-foreground">{formatCurrency(invoiceBalance(t.invoice), t.invoice.currency)}</p>
              <p className="mt-1 text-xs text-muted-foreground">Invoice {t.invoice.id}.</p>
              <Button className="mt-3 w-full" onClick={() => setPayTarget(t)}>
                Pay Now
              </Button>
            </div>
          ))}
        </div>

        )}

        <p className="mt-4 text-xs text-muted-foreground">
          {paymentsHidden() ? "This page updates automatically." : "Already paid? It can take a minute to reflect — this page updates automatically."}
        </p>

        {askedOnce && !checking && (
          <InlineAlert variant={loadError ? "error" : "info"} className="mt-4 text-left">
            {loadError ? `Couldn't check just now. ${loadError}` : "Checked just now: access is still on hold."}
          </InlineAlert>
        )}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <Button variant="outline" className="flex-1" onClick={handleCheckAgain} disabled={checking}>
            <RefreshCw className={checking ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
            {checking ? "Checking…" : "Check again"}
          </Button>
          <Button variant="ghost" className="flex-1" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Log out
          </Button>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Need help? Email{" "}
          <a href={`mailto:${TERMS_EMAILS[0]}`} className="font-semibold text-primary underline underline-offset-2">
            {TERMS_EMAILS[0]}
          </a>
        </p>
      </Card>

      {payTarget && (
        <PayNowModal
          open={!!payTarget}
          onOpenChange={handleModalClose}
          amount={invoiceBalance(payTarget.invoice)}
          invoiceLabel={payTarget.invoice.id}
          invoiceId={payTarget.invoice.apiId}
          currency={payTarget.invoice.currency}
        />
      )}
    </div>
  );
}
