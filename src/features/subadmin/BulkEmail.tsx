import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Loader2, Mail, MessageSquare, Send, Users2 } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { InlineAlert } from "@/components/InlineAlert";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DataTable, type DataTableColumn } from "@/components/DataTable";
import { EmptyState } from "@/components/EmptyState";
import { CHILDREN } from "@/data/children";
import { BATCHES } from "@/data/batches";
import { CHART_PALETTE } from "@/lib/roles";
import { apiEnabled, userMessage } from "@/lib/api";
import { useSession } from "@/state/session";
import { useApiData } from "@/api/hooks";
import { listBatches } from "@/api/batches";
import {
  getBulkEmailRecipientCount,
  sendBulkEmail,
  waitForBulkEmailDelivery,
  getBulkEmailHistory,
  getBulkEmailBlastDetail,
  getEmailHistory,
  type ApiBulkEmailBlastDetail,
  type ApiBulkEmailHistoryItem,
  type ApiEmailHistoryItem,
  type EmailNotificationType,
} from "@/api/reports";
import { cn, formatDate } from "@/lib/utils";

type Scope = "all" | "batch";

const MOCK_BATCH_OPTIONS = BATCHES.map((b) => ({ id: b.id, name: b.name }));

const STATUS_VARIANT = {
  Sent: "success",
  Read: "success",
  Failed: "destructive",
  Pending: "muted",
} as const;

/**
 * Delegated-portal Bulk Email — ported from admin/BulkEmail.tsx + admin/BulkEmailHistory.tsx,
 * combined into one tabbed page (they're the same "Communication" feature: compose + past sends).
 * CommunicationsController's bulk-email POST is Communication:Create; the recipient-count preview
 * and both history endpoints are Communication:View — the menu gate that reaches this page already
 * implies View, so only the Send action itself needs its own check.
 */
export default function SubAdminBulkEmail() {
  const { hasPermission } = useSession();
  const canSend = !apiEnabled() || hasPermission("Communication", "Create");

  return (
    <div>
      <PageHeader
        eyebrow="Communication"
        title="Bulk Email"
        description="Compose an announcement to all active students or a specific batch, and review past sends."
      />
      <Tabs defaultValue="compose">
        <TabsList>
          <TabsTrigger value="compose">Compose</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>
        <TabsContent value="compose">
          <ComposePanel canSend={canSend} />
        </TabsContent>
        <TabsContent value="history">
          <HistoryPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ComposePanel({ canSend }: { canSend: boolean }) {
  const { toast } = useToast();
  const { hasPermission } = useSession();
  // GET /api/batches requires CourseBatchManagement:View server-side, a separate grant from
  // Communication (this page's own gate) — an account that can send bulk email doesn't
  // necessarily also have it (e.g. Admission's default grant set lacks it). Same gate as
  // subadmin/Sessions.tsx, Enrollments.tsx and Resources.tsx for the identical call.
  const canSeeBatches = !apiEnabled() || hasPermission("CourseBatchManagement", "View");
  const { data: batchOptions, loading: batchesLoading, error: batchesError, reload: reloadBatches } = useApiData(
    () => (canSeeBatches ? listBatches().then((batches) => batches.map((b) => ({ id: b.id, name: b.name }))) : Promise.resolve([])),
    MOCK_BATCH_OPTIONS
  );
  const [scope, setScope] = useState<Scope>("all");
  const [batchId, setBatchId] = useState(BATCHES[0].id);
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
  const [sendConfirmOpen, setSendConfirmOpen] = useState(false);

  const usingApi = apiEnabled();
  const activeStudents = useMemo(() => CHILDREN.filter((c) => c.enrollmentComplete), []);

  // Until the real batches load, batchId still holds a demo id: never count or send with it.
  const batchMissing = scope === "batch" && !batchOptions.some((b) => b.id === batchId);
  const [apiCount, setApiCount] = useState<number | null>(null);
  const [countError, setCountError] = useState<string | null>(null);
  const [countAttempt, setCountAttempt] = useState(0);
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

  if (!canSend) {
    return (
      <EmptyState
        icon={Mail}
        title="No permission to send Bulk Email"
        description="This role hasn't been granted Communication: Create. Ask an admin to grant it, or use the History tab to review past sends."
      />
    );
  }

  const failed = outcome?.failed ?? 0;
  // In demo mode nothing is polled, so there is no outcome to wait for.
  const stillSending = usingApi && sent && !outcome;

  if (sent) {
    return (
      <Card className="mx-auto mt-5 max-w-lg">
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
    );
  }

  return (
    <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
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
              {batchesError && (
                <p role="alert" className="text-sm font-medium text-destructive">
                  Couldn&apos;t load the batches ({batchesError}).{" "}
                  <button type="button" className="underline" onClick={reloadBatches}>
                    Retry
                  </button>
                </p>
              )}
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
              ) : batchMissing && !batchesLoading ? (
                <>{batchOptions.length === 0 ? "No batch to send to." : "Choose a batch first."}</>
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

const TYPE_LABELS: Record<EmailNotificationType, string> = {
  BookingConfirmation: "Booking Confirmation",
  SessionReminder: "Session Reminder",
  NoShowAlert: "No-Show Alert",
  DelayedSessionAlert: "Delayed Session Alert",
  PaymentReminder: "Payment Reminder",
  PaymentReceived: "Payment Received",
  FeeSuspension: "Fee Suspension",
  LeaveStatusUpdate: "Leave Status Update",
  AttendanceUpdate: "Attendance Update",
  PerformanceSummary: "Performance Summary",
  PayoutStatement: "Payout Statement",
  General: "General",
};

/** "Bulk" and "All" are this screen's own view modes; every other value is a real
 *  NotificationType, narrowing "All" down to just that one type. */
type ViewFilter = "Bulk" | "All" | EmailNotificationType;

const VIEW_OPTIONS: { value: ViewFilter; label: string }[] = [
  { value: "Bulk", label: "Bulk Email" },
  { value: "All", label: "All Emails" },
  ...(Object.entries(TYPE_LABELS) as [EmailNotificationType, string][]).map(([value, label]) => ({ value, label })),
];

function HistoryPanel() {
  // Defaults to Bulk Email (today's behavior) -- switching this is what loads every other
  // email ever sent to a user instead, itself narrowed to one type or left at "All Emails".
  const [view, setView] = useState<ViewFilter>("Bulk");

  return (
    <div className="mt-5">
      <div className="mb-4 flex items-center gap-2">
        <Label htmlFor="bulk-email-history-view" className="text-sm text-muted-foreground">
          Show
        </Label>
        <Select value={view} onValueChange={(v) => setView(v as ViewFilter)}>
          <SelectTrigger id="bulk-email-history-view" className="w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {VIEW_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {view === "Bulk" ? (
        <BulkEmailSubPanel />
      ) : (
        // Keyed by the filter so switching type/"All" remounts fresh instead of needing its
        // own effect to trigger a refetch — useApiData only refetches on its own reload().
        <OtherEmailsSubPanel key={view} type={view === "All" ? undefined : view} />
      )}
    </div>
  );
}

function BulkEmailSubPanel() {
  const { data: history, loading, error, reload } = useApiData(getBulkEmailHistory, []);
  const [openBlastId, setOpenBlastId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ApiBulkEmailBlastDetail | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  function openBlast(row: ApiBulkEmailHistoryItem) {
    setOpenBlastId(row.id);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    getBulkEmailBlastDetail(row.id)
      .then(setDetail)
      .catch((err: unknown) => setDetailError(userMessage(err, "Could not load this email.")))
      .finally(() => setDetailLoading(false));
  }

  const columns: DataTableColumn<ApiBulkEmailHistoryItem>[] = [
    {
      key: "subject",
      header: "Subject",
      sortable: true,
      accessor: (row) => row.subject,
      render: (row) => (
        <div className="flex items-center gap-2 font-medium text-foreground">
          <Mail className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          {row.subject}
        </div>
      ),
    },
    {
      key: "scope",
      header: "Sent to",
      render: (row) => (row.scope === "Batch" ? (row.batchName ?? "One batch") : "All active parents"),
    },
    {
      key: "sentByName",
      header: "Sent by",
      render: (row) => row.sentByName,
    },
    {
      key: "sentAtUtc",
      header: "Sent on",
      sortable: true,
      accessor: (row) => new Date(row.sentAtUtc).getTime(),
      render: (row) => formatDate(row.sentAtUtc, "datetime"),
    },
    {
      key: "status",
      header: "Delivery",
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="success">{row.successCount} delivered</Badge>
          {row.failureCount > 0 && <Badge variant="destructive">{row.failureCount} failed</Badge>}
        </div>
      ),
    },
  ];

  return (
    <>
      <DataTable
        data={history}
        loading={loading && history.length === 0}
        columns={columns}
        rowKey={(row) => row.id}
        onRowClick={openBlast}
        searchPlaceholder="Search by subject or sender…"
        searchFn={(row, q) => row.subject.toLowerCase().includes(q.toLowerCase()) || row.sentByName.toLowerCase().includes(q.toLowerCase())}
        emptyTitle="No Bulk Email sent yet"
        emptyDescription="Sends from the Compose tab will show up here with delivery status and replies."
        error={error}
        onRetry={reload}
      />

      <Dialog open={openBlastId !== null} onOpenChange={(open) => !open && setOpenBlastId(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{detail?.subject ?? "Bulk Email"}</DialogTitle>
            <DialogDescription>
              {detail && (
                <>
                  Sent by {detail.sentByName} on {formatDate(detail.sentAtUtc, "datetime")} to{" "}
                  {detail.scope === "Batch" ? (detail.batchName ?? "one batch") : "all active parents"}.
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <div className="flex justify-center py-8 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : detail ? (
            <div className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto">
              {detail.recipients.map((r) => (
                <div key={r.id} className="rounded-lg border border-border p-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-foreground">{r.recipientName}</p>
                      <p className="break-all text-xs text-muted-foreground">{r.email}</p>
                    </div>
                    <Badge variant={STATUS_VARIANT[r.status]}>{r.status}</Badge>
                  </div>
                  {r.status === "Failed" && r.errorMessage && (
                    <p className="mt-2 text-xs font-medium text-destructive">{r.errorMessage}</p>
                  )}
                  {r.replyMessage && (
                    <div className="mt-2.5 flex items-start gap-2 rounded-md bg-muted/40 p-2.5">
                      <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <div>
                        <p className="text-sm text-foreground">{r.replyMessage}</p>
                        {r.replyAtUtc && (
                          <p className="mt-1 text-[11px] text-muted-foreground">Replied {formatDate(r.replyAtUtc, "datetime")}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : detailError ? (
            <InlineAlert variant="error">{detailError}</InlineAlert>
          ) : null}

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenBlastId(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Every individual (non-Bulk-Email) email sent to a user — reminders, booking confirmations,
 *  payment notices, and the rest of NotificationType — one row per recipient per send. */
function OtherEmailsSubPanel({ type }: { type?: EmailNotificationType }) {
  const { data: emails, loading, error, reload } = useApiData(() => getEmailHistory(type), []);

  const columns: DataTableColumn<ApiEmailHistoryItem>[] = [
    {
      key: "subject",
      header: "Subject",
      sortable: true,
      accessor: (row) => row.subject ?? "",
      render: (row) => (
        <div className="flex items-center gap-2 font-medium text-foreground">
          <Mail className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          {row.subject ?? "(no subject)"}
        </div>
      ),
    },
    {
      key: "recipient",
      header: "Recipient",
      sortable: true,
      accessor: (row) => row.recipientName,
      render: (row) => (
        <div>
          <p className="text-sm text-foreground">{row.recipientName}</p>
          <p className="text-xs text-muted-foreground">{row.recipientEmail}</p>
        </div>
      ),
    },
    {
      key: "type",
      header: "Type",
      sortable: true,
      accessor: (row) => TYPE_LABELS[row.type],
      render: (row) => <Badge variant="outline">{TYPE_LABELS[row.type]}</Badge>,
    },
    {
      key: "sentAtUtc",
      header: "Sent on",
      sortable: true,
      accessor: (row) => new Date(row.sentAtUtc ?? row.createdAtUtc).getTime(),
      render: (row) => formatDate(row.sentAtUtc ?? row.createdAtUtc, "datetime"),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => <Badge variant={STATUS_VARIANT[row.status]}>{row.status}</Badge>,
    },
  ];

  return (
    <>
      <DataTable
        data={emails}
        loading={loading && emails.length === 0}
        columns={columns}
        rowKey={(row) => row.id}
        searchPlaceholder="Search by subject or recipient…"
        searchFn={(row, q) =>
          (row.subject ?? "").toLowerCase().includes(q.toLowerCase()) || row.recipientName.toLowerCase().includes(q.toLowerCase())
        }
        emptyTitle="No emails found"
        emptyDescription="Reminders, confirmations and other system emails will show up here as they're sent."
        error={error}
        onRetry={reload}
      />
    </>
  );
}
