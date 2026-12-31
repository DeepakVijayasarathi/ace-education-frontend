import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { InlineAlert } from "@/components/InlineAlert";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useApiData } from "@/api/hooks";
import { cancelMyDeletion, getMyDeletionRequest, requestMyDeletion, type MyDeletionRequest } from "@/api/accountDeletion";
import { userMessage } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { DELETION_TEXT } from "./deletionText";

export default function DeleteAccount({ kind }: { kind: "parent" | "teacher" }) {
  const { data, loading, error, reload } = useApiData<MyDeletionRequest | null>(async () => (await getMyDeletionRequest()) ?? null, null);
  const [pin, setPin] = useState("");
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const pending = data?.status === "Pending";
  const text = DELETION_TEXT[kind];

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      setPin("");
      reload();
    } catch (err) {
      setActionError(userMessage(err, "That did not work. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (/^\d{4}$/.test(pin)) setConfirming(true);
  }

  return (
    <div className="max-w-2xl">
      <PageHeader title="Delete my account" description="Ask us to permanently delete your account. Our team reviews each request." />
      {error && <InlineAlert variant="error" className="mb-4">{error}</InlineAlert>}

      <Card>
        <CardContent className="space-y-4 p-4 text-sm sm:p-6">
          <div>
            <h2 className="font-semibold">What will be deleted</h2>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {text.removed.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-semibold">What we must keep</h2>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {text.kept.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="mt-2 text-muted-foreground">{DELETION_TEXT.alsoKept}</p>
          </div>

          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin" aria-label="Loading" />
          ) : pending ? (
            <div className="space-y-3 rounded-lg border p-3">
              <p role="status" className="font-medium">
                Deletion requested on {formatDate(data.requestedAtUtc)}. It is waiting for our team. You can keep using your account
                until it is approved.
              </p>
              {actionError && <InlineAlert variant="error">{actionError}</InlineAlert>}
              <Button variant="outline" disabled={busy} onClick={() => run(cancelMyDeletion)}>
                Cancel my request
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3 border-t pt-4">
              {data?.status === "Rejected" && (
                <p role="status" className="font-medium">
                  Your last request was not approved: {data.adminNote}
                </p>
              )}
              <div className="grid gap-1.5">
                <Label htmlFor="del-reason">Reason (optional)</Label>
                <Textarea id="del-reason" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="del-pin">Your 4-digit PIN</Label>
                <Input
                  id="del-pin"
                  type="password"
                  inputMode="numeric"
                  autoComplete="current-password"
                  className="max-w-40"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                />
              </div>
              {/* Beside the button: at the top of the page it was out of sight on a phone. */}
              {actionError && <InlineAlert variant="error">{actionError}</InlineAlert>}
              <Button type="submit" variant="destructive" disabled={pin.length !== 4 || busy}>
                Request deletion
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Request account deletion?"
        description="Once our team approves it, this cannot be undone."
        confirmLabel="Yes, request deletion"
        destructive
        onConfirm={() => run(() => requestMyDeletion(pin, reason.trim() || undefined))}
      />
    </div>
  );
}
