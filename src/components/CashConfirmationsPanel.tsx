import { useRef, useState } from "react";
import { Banknote, Check, Loader2, Lock, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { InlineAlert } from "@/components/InlineAlert";
import { apiEnabled, userMessage } from "@/lib/api";
import { useApiData } from "@/api/hooks";
import { useSession } from "@/state/session";
import { listCashIntents, confirmCashIntent, rejectCashIntent, type ApiCashIntent } from "@/api/billing";
import { formatCurrency, formatDate } from "@/lib/utils";

/**
 * Pending "pay by cash" declarations a parent made from their portal, awaiting the
 * centre's confirmation once the money is actually collected. Shown to whichever
 * staff login owns billing follow-up — Admin, Sub Admin (with Billing & Finance
 * access) or Admission Team — sourced from the same API so every login sees the
 * same queue. The Confirm/Reject buttons themselves only render for a login that's
 * been explicitly granted Approve on Billing & Finance — everyone else with just
 * View access sees the queue read-only, matching how the backend endpoint is gated.
 */
export function CashConfirmationsPanel() {
  const { data: intents, loading, error: loadError, reload } = useApiData<ApiCashIntent[]>(() => listCashIntents(), []);
  const [amountDrafts, setAmountDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Tier 2 (plain, non-destructive confirm): this creates a financial record but is
  // correctable if the amount is wrong, unlike an actual refund disbursement.
  const [confirmTarget, setConfirmTarget] = useState<ApiCashIntent | null>(null);
  // A second click before the dialog shows its busy state joins the request already running.
  const confirming = useRef<Promise<void> | null>(null);
  const { hasPermission } = useSession();
  const canApprove = hasPermission("BillingFinance", "Approve");

  // Returning null (rather than an explanatory empty state) here used to leave the
  // "Pending Cash Confirmations" section heading in admin/Billing.tsx and
  // admission/Payments.tsx floating over a blank gap in demo mode, which reads as a
  // broken/incomplete section rather than an intentional demo-mode state.
  if (!apiEnabled()) {
    return (
      <EmptyState
        icon={Banknote}
        title="Sample data"
        description="Sample data: parents' real cash payments will appear here to confirm once the live system is connected."
      />
    );
  }

  /** The typed figure, or what the parent declared when the box is blank. */
  const amountFor = (intent: ApiCashIntent) => {
    const draft = amountDrafts[intent.transactionId];
    return draft ? Number(draft) : intent.amount;
  };

  // Rejects on failure so ConfirmDialog stays open and shows why.
  async function handleConfirm(intent: ApiCashIntent) {
    setError(null);
    setBusyId(intent.transactionId);
    try {
      await confirmCashIntent(intent.transactionId, amountDrafts[intent.transactionId] ? amountFor(intent) : undefined);
    } catch (e) {
      throw new Error(userMessage(e, "Could not confirm this payment."));
    } finally {
      confirming.current = null;
      setBusyId(null);
      // After a failure too: a stale intent (invoice already paid) is closed server-side, so
      // refreshing takes it out of the queue behind the dialog.
      reload();
    }
  }

  async function handleReject(intent: ApiCashIntent) {
    setError(null);
    setBusyId(intent.transactionId);
    try {
      await rejectCashIntent(intent.transactionId, "Not collected");
      reload();
    } catch (e) {
      setError(userMessage(e, "Could not reject this intent."));
    } finally {
      setBusyId(null);
    }
  }

  const list =
    intents.length > 0 ? (
    <div className="flex flex-col gap-3">
      {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
      {loadError && (
        <InlineAlert variant="warning">
          Couldn't refresh this list, so it may be out of date ({loadError}).{" "}
          <button type="button" className="underline" onClick={reload}>
            Retry
          </button>
        </InlineAlert>
      )}
      {intents.map((intent) => (
        <Card key={intent.transactionId} className="border-warning/40">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-warning/15 text-warning-foreground">
                <Banknote className="h-[18px] w-[18px]" />
              </span>
              <div>
                <p className="font-semibold text-foreground">{intent.parentName}</p>
                <p className="text-xs text-muted-foreground">
                  Invoice {intent.invoiceNumber} · Declared {formatCurrency(intent.amount, intent.currency)} on {formatDate(intent.requestedAtUtc.slice(0, 10))} · Ref {intent.reference}
                </p>
              </div>
            </div>
            {canApprove ? (
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor={`cash-${intent.transactionId}`} className="text-xs text-muted-foreground">
                  Amount collected ({intent.currency})<span className="sr-only"> for invoice {intent.invoiceNumber}</span>
                </label>
                <Input
                  id={`cash-${intent.transactionId}`}
                  type="number"
                  inputMode="decimal"
                  min={0.01}
                  step="any"
                  className="w-32"
                  placeholder={String(intent.amount)}
                  value={amountDrafts[intent.transactionId] ?? ""}
                  onChange={(e) =>
                    setAmountDrafts((prev) => ({ ...prev, [intent.transactionId]: e.target.value }))
                  }
                />
                <Button
                  size="sm"
                  disabled={busyId === intent.transactionId || !(amountFor(intent) > 0)}
                  onClick={() => setConfirmTarget(intent)}
                >
                  <Check className="h-3.5 w-3.5" />
                  Confirm collected
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busyId === intent.transactionId}
                  onClick={() => handleReject(intent)}
                >
                  <X className="h-3.5 w-3.5" />
                  Reject
                </Button>
              </div>
            ) : (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Lock className="h-3.5 w-3.5" />
                Ask your Admin for Approve access on Billing & Finance to act on this.
              </span>
            )}
          </CardContent>
        </Card>
      ))}
      {canApprove && (
        <p className="text-xs text-muted-foreground">
          Leave the amount blank to confirm what the parent declared; type a different figure only if the cash collected differs.
        </p>
      )}
    </div>
    ) : loadError ? (
      <ErrorState
        title="Couldn't load cash confirmations"
        description={`There may be payments waiting that aren't shown here. ${loadError}`}
        onRetry={reload}
      />
    ) : loading ? (
      <p role="status" className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading cash confirmations…
      </p>
    ) : (
      <EmptyState
        icon={Banknote}
        title="No pending cash confirmations"
        description="Every parent who chose to pay in cash has been confirmed or rejected."
      />
    );

  return (
    <>
      {list}
      {/* Outside the list: a failed confirm can empty the queue, and its message must stay up. */}
      <ConfirmDialog
        open={!!confirmTarget}
        onOpenChange={(open) => !open && setConfirmTarget(null)}
        title="Confirm this cash payment was collected?"
        description={
          confirmTarget
            ? `Marks ${formatCurrency(amountFor(confirmTarget), confirmTarget.currency)} as received from ${confirmTarget.parentName} against invoice ${confirmTarget.invoiceNumber}.`
            : undefined
        }
        confirmLabel="Confirm collected"
        onConfirm={() => {
          if (confirmTarget) return (confirming.current ??= handleConfirm(confirmTarget));
        }}
      />
    </>
  );
}
