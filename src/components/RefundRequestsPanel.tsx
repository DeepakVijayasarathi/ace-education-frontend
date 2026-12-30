import { useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, HandCoins, Loader2, Lock, Undo2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { InlineAlert } from "@/components/InlineAlert";
import { apiEnabled, userMessage } from "@/lib/api";
import { useApiData } from "@/api/hooks";
import { useSession } from "@/state/session";
import { listRefunds, reviewRefund, type ApiRefund } from "@/api/billing";
import { formatCurrency } from "@/lib/utils";

const REFERENCE_MAX = 200;

/**
 * Refund requests awaiting the centre's decision — raised from an invoice's
 * payment history (Billing → invoice detail). Approving disburses through the
 * original gateway (Razorpay/Cashfree) for a real payment, or is just a record
 * for cash; "Refunded manually" records money staff already sent themselves;
 * rejecting only closes the request, no money moves either way.
 * Also lists refunds left Approved: the gateway call's outcome is unknown, so
 * they can only be closed by hand once someone has checked.
 * Mirrors CashConfirmationsPanel's shape: everyone with View sees the queue,
 * only a login granted Approve on Billing & Finance can act on it.
 */
export function RefundRequestsPanel() {
  const { data: refunds, loading, error: loadError, reload } = useApiData<ApiRefund[]>(() => listRefunds(), []);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Approving irreversibly disburses real money via the gateway (Tier 1: destructive
  // ConfirmDialog required) — rejecting just closes the request, no money moves, so it
  // fires directly like it always has.
  const [approveTarget, setApproveTarget] = useState<ApiRefund | null>(null);
  const [manualTarget, setManualTarget] = useState<ApiRefund | null>(null);
  const [reference, setReference] = useState("");
  // A second click before the dialog shows its busy state joins the request already running.
  const approving = useRef<Promise<void> | null>(null);
  const { hasPermission } = useSession();
  const canApprove = hasPermission("BillingFinance", "Approve");

  const open = useMemo(
    () => [...refunds.filter((r) => r.status === "Requested"), ...refunds.filter((r) => r.status === "Approved")],
    [refunds]
  );

  // See CashConfirmationsPanel for why this renders an explanatory empty state
  // instead of null — a bare null leaves the "Pending Refund Requests" heading in
  // admin/Billing.tsx floating over blank space in demo mode.
  if (!apiEnabled()) {
    return (
      <EmptyState
        icon={Undo2}
        title="Sample data"
        description="Sample data: real refund requests will appear here to review once the live system is connected."
      />
    );
  }

  // Rejects on failure so ConfirmDialog stays open and shows why.
  async function handleApprove(refund: ApiRefund, manualReference?: string) {
    setError(null);
    setBusyId(refund.id);
    try {
      await reviewRefund(refund.id, true, manualReference);
    } catch (e) {
      throw new Error(userMessage(e, "Could not approve this refund."));
    } finally {
      approving.current = null;
      setBusyId(null);
      // After a failure too: the refund may now be stuck, or already reviewed by someone else.
      reload();
    }
  }

  async function handleReject(refund: ApiRefund) {
    setError(null);
    setBusyId(refund.id);
    try {
      await reviewRefund(refund.id, false);
      reload();
    } catch (e) {
      setError(userMessage(e, "Could not reject this refund."));
    } finally {
      setBusyId(null);
    }
  }

  const list =
    open.length > 0 ? (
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
        {open.map((refund) => {
          const stuck = refund.status === "Approved";
          return (
            <Card key={refund.id} className={stuck ? "border-destructive/40" : "border-warning/40"}>
              <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-warning/15 text-warning-foreground">
                    <Undo2 className="h-[18px] w-[18px]" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">
                      {formatCurrency(refund.amount, refund.currency)} — {refund.invoiceNumber ?? "Invoice"}
                    </p>
                    <p className="text-xs text-muted-foreground">{refund.reason}</p>
                    {stuck && (
                      <>
                        <Badge variant="destructive" className="mt-1.5">
                          <AlertTriangle className="h-3 w-3" />
                          Stuck, needs checking
                        </Badge>
                        <p className="mt-1 max-w-md text-xs text-muted-foreground">
                          Approved, but we don't know if the money went out. Check the payment gateway's own dashboard before sending anything.
                        </p>
                      </>
                    )}
                  </div>
                </div>
                {canApprove ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {!stuck && (
                      <Button size="sm" disabled={busyId === refund.id} onClick={() => setApproveTarget(refund)}>
                        <Check className="h-3.5 w-3.5" />
                        Approve &amp; refund
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === refund.id}
                      onClick={() => {
                        setReference("");
                        setManualTarget(refund);
                      }}
                    >
                      <HandCoins className="h-3.5 w-3.5" />
                      Refunded manually
                    </Button>
                    {!stuck && (
                      <Button size="sm" variant="outline" disabled={busyId === refund.id} onClick={() => handleReject(refund)}>
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </Button>
                    )}
                  </div>
                ) : (
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Lock className="h-3.5 w-3.5" />
                    Ask your Admin for Approve access on Billing &amp; Finance to act on this.
                  </span>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    ) : loadError ? (
      <ErrorState
        title="Couldn't load refund requests"
        description={`There may be requests waiting that aren't shown here. ${loadError}`}
        onRetry={reload}
      />
    ) : loading ? (
      <p role="status" className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading refund requests…
      </p>
    ) : (
      <EmptyState
        icon={Undo2}
        title="No pending refund requests"
        description="Refunds raised from an invoice's payment history will appear here for review."
      />
    );

  return (
    <>
      {list}
      {/* Outside the list: a failed approval can empty the queue, and its message must stay up. */}
      <ConfirmDialog
        open={!!approveTarget}
        onOpenChange={(next) => !next && setApproveTarget(null)}
        title="Approve this refund?"
        description={
          approveTarget
            ? `If this was paid online, ${formatCurrency(approveTarget.amount, approveTarget.currency)} is sent back through the payment gateway right away. If it was paid in cash, no money is sent: this only records that you handed the cash back. This can't be undone from here.`
            : undefined
        }
        confirmLabel="Approve & refund"
        destructive
        onConfirm={() => {
          if (approveTarget) return (approving.current ??= handleApprove(approveTarget));
        }}
      />
      <ConfirmDialog
        open={!!manualTarget}
        onOpenChange={(next) => !next && setManualTarget(null)}
        title="Record a manual refund?"
        description={
          manualTarget
            ? `No money will be sent by the system. This only records that you have already returned ${formatCurrency(manualTarget.amount, manualTarget.currency)} for ${manualTarget.invoiceNumber ?? "this invoice"} yourself, for example by bank transfer. This can't be undone from here.`
            : undefined
        }
        confirmLabel="Record refund"
        confirmDisabled={!reference.trim()}
        onConfirm={() => {
          if (manualTarget) return (approving.current ??= handleApprove(manualTarget, reference.trim()));
        }}
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="manual-refund-reference">Payment reference (required)</Label>
          <Input
            id="manual-refund-reference"
            required
            maxLength={REFERENCE_MAX}
            placeholder="e.g. the bank UTR number"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
          />
        </div>
      </ConfirmDialog>
    </>
  );
}
