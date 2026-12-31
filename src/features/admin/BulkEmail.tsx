import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Mail, Send, Users2 } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { InlineAlert } from "@/components/InlineAlert";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CHILDREN } from "@/data/children";
import { BATCHES } from "@/data/batches";
import { CHART_PALETTE } from "@/lib/roles";
import { apiEnabled, userMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useApiData } from "@/api/hooks";
import { listBatches } from "@/api/batches";
import { getBulkEmailRecipientCount, sendBulkEmail, waitForBulkEmailDelivery } from "@/api/reports";

type Scope = "all" | "batch";

const MOCK_BATCH_OPTIONS = BATCHES.map((b) => ({ id: b.id, name: b.name }));

export default function AdminBulkEmail() {
  const { toast } = useToast();
  const { data: batchOptions, error: batchesError, reload: reloadBatches } = useApiData(
    () => listBatches().then((batches) => batches.map((b) => ({ id: b.id, name: b.name }))),
    MOCK_BATCH_OPTIONS
  );
  const [scope, setScope] = useState<Scope>("all");
  const [batchId, setBatchId] = useState(() => (apiEnabled() ? "" : BATCHES[0].id));
  useEffect(() => {
    if (batchOptions.length > 0) setBatchId(batchOptions[0].id);
  }, [batchOptions]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sent, setSent] = useState(false);
  const [sentCount, setSentCount] = useState<number | null>(null);
  /** Final delivery counts; null when the server had not finished by the time we stopped waiting. */
  const [outcome, setOutcome] = useState<{ success: number; failed: number } | null>(null);
  const [sending, setSending] = useState(false);
  const [sendProgress, setSendProgress] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  // The largest blast radius on the portal ("All Active Students") deserves a
  // confirm step before it fires, even though it's not a Tier-1 financial action.
  const [sendConfirmOpen, setSendConfirmOpen] = useState(false);

  const usingApi = apiEnabled();
  const activeStudents = useMemo(() => CHILDREN.filter((c) => c.enrollmentComplete), []);

  // Live recipient count from the server, resolved by the same rule the send uses;
  // demo mode counts the mock roster.
  const [apiCount, setApiCount] = useState<number | null>(null);
  const [countError, setCountError] = useState<string | null>(null);
  const [countAttempt, setCountAttempt] = useState(0);
  // An empty batch id means "everyone" to the server, so per-batch waits for a real choice.
  const batchMissing = scope === "batch" && !batchId;
  useEffect(() => {
    if (!usingApi) return;
    let cancelled = false;
    setApiCount(null);
    setCountError(null);
    if (batchMissing) return;
    getBulkEmailRecipientCount(scope === "batch" ? batchId : undefined)
      .then((count) => {
        if (!cancelled) setApiCount(count);
      })
      .catch((err: unknown) => {
        if (!cancelled) setCountError(userMessage(err, "Please try again."));
      });
    return () => {
      cancelled = true;
    };
  }, [usingApi, scope, batchId, batchMissing, countAttempt]);

  const recipientCount = useMemo(() => {
    if (sentCount !== null) return sentCount;
    if (usingApi) return apiCount;
    if (scope === "all") return activeStudents.length;
    return CHILDREN.filter((c) => c.batchId === batchId).length;
  }, [scope, batchId, activeStudents, sentCount, usingApi, apiCount]);

  async function handleSend() {
    if (!apiEnabled()) {
      setSent(true);
      return;
    }
    setSending(true);
    setSendError(null);
    try {
      const startedAt = Date.now();
      const result = await sendBulkEmail({ subject, body, batchId: scope === "batch" ? batchId : undefined });
      setSendProgress(`0 of ${result.recipientCount}`);
      // Delivery runs in the background on the server; keep the spinner up until it's done.
      const delivery = await waitForBulkEmailDelivery(subject, startedAt, (done, total) => setSendProgress(`${done} of ${total}`));
      setSentCount(result.recipientCount);
      setOutcome(delivery);
      setSent(true);
      if (delivery && delivery.failed > 0) {
        toast({ variant: "error", title: delivery.success ? "Email sent with some failures" : "Email not delivered", description: `Delivered to ${delivery.success} of ${result.recipientCount} recipient(s); ${delivery.failed} failed. See Bulk Email History.` });
      } else if (!delivery) {
        toast({ variant: "default", title: "Still sending", description: "See Bulk Email History for the result." });
      } else {
        toast({ variant: "success", title: "Email sent", description: `Delivered to ${result.recipientCount} recipient(s).` });
      }
    } catch (err) {
      const message = userMessage(err, "Couldn't send the email. Please try again.");
      setSendError(message);
      toast({ variant: "error", title: "Couldn't send email", description: message });
    } finally {
      setSending(false);
      setSendProgress(null);
    }
  }

  function handleComposeAnother() {
    setSent(false);
    // Otherwise the next message would show, and unlock Send on, the last one's count.
    setSentCount(null);
    setOutcome(null);
    setSubject("");
    setBody("");
    setSendError(null);
  }

  const failed = outcome?.failed ?? 0;
  // In demo mode nothing is polled, so there is no outcome to wait for.
  const stillSending = usingApi && sent && !outcome;

  if (sent) {
    return (
      <div>
        <PageHeader eyebrow="Communication" title="Bulk Email" description="Compose to all active students or a specific batch." />
        <Card className="mx-auto max-w-lg">
          <CardContent className="flex flex-col items-center gap-4 p-10 text-center">
            <span className={cn("flex h-16 w-16 items-center justify-center rounded-full", failed ? "bg-destructive/15 text-destructive" : "bg-success/15 text-success")}>
              {failed ? <AlertTriangle className="h-8 w-8" /> : <CheckCircle2 className="h-8 w-8" />}
            </span>
            <div>
              <h3 className="text-lg font-bold text-foreground">
                {stillSending ? "Still sending…" : failed ? (outcome?.success ? "Some emails failed" : "Email not delivered") : "Email sent!"}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                &quot;{subject || "Untitled message"}&quot; {stillSending ? "is still going out" : "was delivered"} to {failed ? `${outcome?.success} of ${recipientCount}` : recipientCount} recipient{recipientCount === 1 ? "" : "s"}.
                {(failed > 0 || stillSending) && " See Bulk Email History for details."}
              </p>
            </div>
            <Button onClick={handleComposeAnother}>
              <Mail className="h-4 w-4" />
              Compose Another
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <PageHeader eyebrow="Communication" title="Bulk Email" description="Compose an announcement to all active students or a specific batch." />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="flex flex-col gap-4 p-5">
            <div className="grid gap-1.5">
              <Label id="bulk-email-scope-label">Recipient scope</Label>
              <Tabs value={scope} onValueChange={(v) => setScope(v as Scope)}>
                <TabsList aria-labelledby="bulk-email-scope-label">
                  <TabsTrigger value="all">All Active Students</TabsTrigger>
                  <TabsTrigger value="batch">Per Batch</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            {scope === "batch" && (
              <div className="grid gap-1.5">
                <Label htmlFor="bulk-email-batch-select">Batch</Label>
                {batchesError && (
                  <InlineAlert variant="error">
                    Couldn&apos;t load the batches ({batchesError}).{" "}
                    <button type="button" className="underline" onClick={reloadBatches}>
                      Retry
                    </button>
                  </InlineAlert>
                )}
                <Select value={batchId} onValueChange={setBatchId}>
                  <SelectTrigger id="bulk-email-batch-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {batchOptions.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="grid gap-1.5">
              <Label htmlFor="email-subject">Subject <span className="text-destructive">*</span></Label>
              <Input id="email-subject" placeholder="e.g. Upcoming holiday schedule" value={subject} onChange={(e) => setSubject(e.target.value)} />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="email-body">Message <span className="text-destructive">*</span></Label>
              <Textarea
                id="email-body"
                placeholder="Write your announcement here…"
                className="min-h-[220px]"
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
            </div>

            <div className="flex flex-col items-start gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                {countError ? (
                  <span role="alert" className="font-medium text-destructive">
                    Couldn&apos;t count the recipients ({countError}), so this can&apos;t be sent yet.{" "}
                    <button type="button" className="underline" onClick={() => setCountAttempt((n) => n + 1)}>
                      Retry
                    </button>
                  </span>
                ) : batchMissing ? (
                  <>Choose a batch to see who will receive this.</>
                ) : recipientCount === null ? (
                  <>Counting recipients…</>
                ) : (
                  <>
                    This will be delivered to <span className="font-semibold text-foreground">{recipientCount}</span> recipient
                    {recipientCount === 1 ? "" : "s"}.
                  </>
                )}
              </p>
              <Button disabled={!subject.trim() || !body.trim() || sending || !recipientCount} onClick={() => setSendConfirmOpen(true)}>
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {sending ? `Sending${sendProgress ? ` ${sendProgress}` : ""}…` : "Send"}
              </Button>
            </div>
            {sendError && <p className="text-sm font-medium text-destructive">{sendError}</p>}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-4 p-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ backgroundColor: `${CHART_PALETTE[4]}1A`, color: CHART_PALETTE[4] }}>
                <Users2 className="h-[18px] w-[18px]" />
              </span>
              <p className="text-sm font-semibold text-foreground">Recipient Preview</p>
            </div>
            <div className="rounded-lg bg-muted/40 p-4 text-center">
              <p className="text-3xl font-bold text-foreground">{recipientCount ?? "—"}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {scope === "all" ? "active students across all batches" : "students in the selected batch"}
              </p>
            </div>
            <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
              {!usingApi && <li>• Delivery is simulated — no real emails are sent.</li>}
              <li>• Recipients are derived live from enrollment and batch data.</li>
              <li>• Use &quot;Per Batch&quot; scope to target a single class roster.</li>
            </ul>
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={sendConfirmOpen}
        onOpenChange={setSendConfirmOpen}
        title="Send this email?"
        description={
          recipientCount !== null
            ? `"${subject || "Untitled message"}" will be delivered to ${recipientCount} recipient${recipientCount === 1 ? "" : "s"} — ${scope === "all" ? "every active student across all batches" : "everyone in the selected batch"}. This can't be recalled once sent.`
            : undefined
        }
        confirmLabel="Send"
        onConfirm={() => {
          setSendConfirmOpen(false);
          return handleSend();
        }}
      />
    </div>
  );
}
