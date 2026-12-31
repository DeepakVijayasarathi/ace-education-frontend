import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCheck, Eye, Loader2, MessageCircle, MessagesSquare, Pause, Play, Plus, RotateCw, Send, Trash2, Users, XCircle } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { DataTable, type DataTableColumn } from "@/components/DataTable";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { InlineAlert } from "@/components/InlineAlert";
import { KpiCard } from "@/components/KpiCard";
import { PageHeader } from "@/components/PageHeader";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { apiEnabled, userMessage } from "@/lib/api";
import { formatDate, setVisibleInterval } from "@/lib/utils";
import { useApiData } from "@/api/hooks";
import {
  deleteCampaign,
  getCampaignMessages,
  getCampaigns,
  getComplianceLog,
  setCampaignAutoRetry,
  setCampaignStatus,
  type CampaignMessage,
  type CampaignMessageStatus,
  type CampaignOverview,
  type CampaignStatus,
  type ComplianceLogEntry,
  type WhatsAppCampaign,
} from "@/api/whatsappCampaigns";
import { WhatsAppCampaignForm } from "./WhatsAppCampaignForm";
import { WhatsAppChat } from "./WhatsAppChat";
import { WhatsAppTemplateForm, WhatsAppTemplateList } from "./WhatsAppTemplates";
import { DEMO_COMPLIANCE_LOG, DEMO_MESSAGES, DEMO_OVERVIEW, INTEREST_CHAT, STARTERS, TRIGGERS, audienceLabel, failureText, previewText, waitingText } from "./whatsappCampaignShared";

const STATUS: Record<CampaignStatus, { label: string; variant: BadgeProps["variant"] }> = {
  Scheduled: { label: "Scheduled", variant: "default" },
  Sending: { label: "Sending", variant: "warning" },
  Completed: { label: "Finished", variant: "success" },
  Cancelled: { label: "Cancelled", variant: "muted" },
  Active: { label: "On", variant: "success" },
  Paused: { label: "Paused", variant: "muted" },
};

const MESSAGE_STATUS: Record<CampaignMessageStatus, { label: string; variant: BadgeProps["variant"] }> = {
  Pending: { label: "Waiting", variant: "muted" },
  Sending: { label: "Sending", variant: "warning" },
  Sent: { label: "Sent", variant: "default" },
  Delivered: { label: "Delivered", variant: "success" },
  Read: { label: "Read", variant: "success" },
  Failed: { label: "Failed", variant: "destructive" },
  Skipped: { label: "Left out", variant: "muted" },
};

const EMPTY: CampaignOverview = { canSend: true, hasReceipts: true, optedOut: 0, campaigns: [] };

export default function WhatsAppCampaigns() {
  const { data, loading, error, reload } = useApiData<CampaignOverview>(getCampaigns, DEMO_OVERVIEW, EMPTY);
  const [tab, setTab] = useState("campaigns");
  const [creating, setCreating] = useState<"message" | "interest" | "template" | null>(null);
  const [open, setOpen] = useState<WhatsAppCampaign | null>(null);
  const [cancelling, setCancelling] = useState<WhatsAppCampaign | null>(null);
  const [deleting, setDeleting] = useState<WhatsAppCampaign | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [retrying, setRetrying] = useState<WhatsAppCampaign | null>(null);
  const { toast } = useToast();

  // Keep the numbers moving while something is going out.
  const moving = data.campaigns.some((c) => c.status === "Sending" || c.waiting > 0);
  useEffect(() => {
    if (!moving || !apiEnabled()) return;
    const timer = setVisibleInterval(reload, 8000);
    return () => clearInterval(timer);
  }, [moving, reload]);

  async function change(campaign: WhatsAppCampaign, status: "Active" | "Paused" | "Sending") {
    if (!apiEnabled()) {
      toast({ title: "Demo only", description: "Nothing was changed." });
      return;
    }
    setBusy(campaign.id);
    try {
      await setCampaignStatus(campaign.id, status);
      toast({ variant: "success", title: status === "Active" ? "Switched on" : status === "Paused" ? "Paused" : "Trying again now" });
    } catch (err) {
      toast({ variant: "error", title: "Couldn't change it", description: userMessage(err) });
    } finally {
      setBusy(null);
      reload();
    }
  }

  async function stopRetry(campaign: WhatsAppCampaign) {
    if (!apiEnabled()) return;
    setBusy(campaign.id);
    try {
      await setCampaignAutoRetry(campaign.id, false);
      toast({ variant: "success", title: "They will not be tried again" });
    } catch (err) {
      toast({ variant: "error", title: "Couldn't change it", description: userMessage(err) });
    } finally {
      setBusy(null);
      reload();
    }
  }

  if (creating === "template") {
    const back = () => {
      setCreating(null);
      setTab("templates");
    };
    return <WhatsAppTemplateForm onClose={back} onCreated={back} />;
  }

  if (creating) {
    return (
      <WhatsAppCampaignForm
        askDetails={creating === "interest"}
        canReceive={data.hasReceipts}
        onNewTemplate={() => setCreating("template")}
        onClose={() => setCreating(null)}
        onCreated={(trigger) => {
          setCreating(null);
          setTab(trigger === "Once" ? "campaigns" : "automations");
          reload();
        }}
      />
    );
  }

  const first = loading && data === EMPTY;
  const failedLoad = error && data === EMPTY ? error : null;
  const sum = (pick: (c: WhatsAppCampaign) => number) => data.campaigns.reduce((total, c) => total + pick(c), 0);
  const sent = sum((c) => c.sent);
  const share = (n: number) => (sent > 0 ? `${Math.round((n / sent) * 100)}% of sent` : undefined);
  const single = data.campaigns.filter((c) => c.trigger === "Once");
  const automations = data.campaigns.filter((c) => c.trigger !== "Once");
  const blocked = !data.canSend || first || !!failedLoad;
  const newButton = (
    <Button onClick={() => setCreating(tab === "templates" ? "template" : "message")} disabled={blocked}>
      <Plus className="h-4 w-4" />{tab === "templates" ? "New template" : "New message"}
    </Button>
  );

  const list = (items: WhatsAppCampaign[], title: string, description: string) =>
    items.length === 0 ? (
      <EmptyState icon={MessageCircle} title={title} description={description} />
    ) : (
      <ul className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {items.map((c) => (
          <CampaignCard key={c.id} campaign={c} busy={busy === c.id} canSend={data.canSend} onOpen={() => setOpen(c)} onCancel={() => setCancelling(c)} onDelete={() => setDeleting(c)} onRetry={(on) => (on ? setRetrying(c) : void stopRetry(c))} onChange={(s) => void change(c, s)} />
        ))}
      </ul>
    );

  return (
    <div>
      <PageHeader title="WhatsApp Campaigns" description="Send approved WhatsApp messages to parents and leads, or let reminders go out by themselves." actions={newButton} />

      {failedLoad ? (
        <ErrorState title="Couldn't load the campaigns" description={failedLoad} onRetry={reload} />
      ) : first ? (
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Loading" />
      ) : (
        <div className="flex flex-col gap-5">
          {!data.canSend && (
            <InlineAlert variant="warning" bordered>
              WhatsApp is not connected yet. Open <Link className="underline" to="/admin/settings">Settings</Link> → Integrations, switch on WhatsApp and add its phoneNumberId, accessToken and businessAccountId.
            </InlineAlert>
          )}
          {data.canSend && !data.hasReceipts && (
            <InlineAlert variant="warning" bordered>
              Delivered, read and STOP replies are not coming in yet. Add the app secret on the <Link className="underline" to="/admin/whatsapp-bot">WhatsApp Bot</Link> screen and connect the webhook in Meta before you message parents.
            </InlineAlert>
          )}
          {error && <InlineAlert variant="error">Couldn&apos;t refresh. These numbers may be old.</InlineAlert>}

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <KpiCard label="Messages sent" value={String(sent)} icon={Send} />
            <KpiCard label="Delivered" value={String(sum((c) => c.delivered))} detail={share(sum((c) => c.delivered))} icon={CheckCheck} tone="success" />
            <KpiCard label="Read" value={String(sum((c) => c.read))} detail={share(sum((c) => c.read))} icon={Eye} />
            <KpiCard label="Replied STOP" value={String(data.optedOut)} detail="Never messaged again" icon={Users} tone="neutral" />
          </div>

          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="campaigns">Campaigns ({single.length})</TabsTrigger>
              <TabsTrigger value="automations">Automations ({automations.length})</TabsTrigger>
              <TabsTrigger value="templates">Templates</TabsTrigger>
              <TabsTrigger value="compliance">Compliance</TabsTrigger>
            </TabsList>
            <TabsContent value="campaigns">
              {list(single, "No campaigns yet", "Send a notice to all parents, one batch or your leads.")}
            </TabsContent>
            <TabsContent value="automations" className="flex flex-col gap-4">
              <InterestExample disabled={blocked} onStart={() => setCreating("interest")} />
              {list(automations, "No automations yet", "Set up fee, class and demo reminders or a welcome message once, and they go out by themselves.")}
            </TabsContent>
            <TabsContent value="templates">
              {data.canSend
                ? <WhatsAppTemplateList />
                : <EmptyState icon={MessageCircle} title="Connect WhatsApp first" description="Your templates and Meta's answers show here after that." />}
            </TabsContent>
            <TabsContent value="compliance">
              <ComplianceLog />
            </TabsContent>
          </Tabs>
        </div>
      )}

      <CampaignDialog campaign={open} onClose={() => setOpen(null)} />
      <ConfirmDialog
        open={!!cancelling}
        onOpenChange={(next) => !next && setCancelling(null)}
        title="Cancel this campaign?"
        description={cancelling?.status === "Sending" ? "Messages already sent cannot be taken back. The rest will not go out." : "Nobody will get this message."}
        cancelLabel="Keep it"
        confirmLabel="Cancel campaign"
        destructive
        onConfirm={async () => {
          if (!cancelling || !apiEnabled()) return;
          try {
            await setCampaignStatus(cancelling.id, "Cancelled");
            toast({ variant: "success", title: "Campaign cancelled" });
          } finally {
            reload();
          }
        }}
      />
      <ConfirmDialog
        open={!!retrying}
        onOpenChange={(next) => !next && setRetrying(null)}
        title={`Try ${retrying?.retryable ?? 0} people again?`}
        description={`WhatsApp blocks another offer to them for 24 hours, so each gets it 24 hours after the first try, all by ${retrying?.retryFromUtc ? formatDate(retrying.retryFromUtc, "datetime") : "tomorrow"}. The message stays the same: check that its dates will still be right. "${retrying ? previewText(retrying.templateBody, retrying.variables) : ""}"`}
        cancelLabel="Not now"
        confirmLabel="Try them again"
        onConfirm={async () => {
          if (!retrying || !apiEnabled()) return;
          try {
            await setCampaignAutoRetry(retrying.id, true);
            toast({ variant: "success", title: "They will be tried again after 24 hours" });
          } finally {
            reload();
          }
        }}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(next) => !next && setDeleting(null)}
        title="Delete this campaign?"
        description="This removes it from the list for good. People who already got the message keep it."
        cancelLabel="Keep it"
        confirmLabel="Delete"
        destructive
        onConfirm={async () => {
          if (!deleting || !apiEnabled()) return;
          try {
            await deleteCampaign(deleting.id);
            toast({ variant: "success", title: "Campaign deleted" });
          } finally {
            reload();
          }
        }}
      />
    </div>
  );
}

/** Shows what the "Are you interested?" follow-up does, and starts one. */
function InterestExample({ disabled, onStart }: { disabled: boolean; onStart: () => void }) {
  const [open, setOpen] = useState(false);
  const { body, examples, footer, quickReplies } = STARTERS[0].template;
  return (
    <Card data-tone={5}>
      <CardContent className="flex flex-wrap items-center gap-4 p-5">
        <span className="tone-solid flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white"><MessagesSquare className="h-5 w-5" aria-hidden /></span>
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="text-base font-bold">Are you interested?</h2>
          <p className="text-sm text-muted-foreground">Send a campaign with a Yes button. Whoever taps Yes is asked for their name, child&apos;s name and age, course and a demo time. They are saved in All Enquiries with the demo booked.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setOpen(true)}><Eye className="h-4 w-4" />See example</Button>
          <Button size="sm" disabled={disabled} onClick={onStart}><Send className="h-4 w-4" />Set it up</Button>
        </div>
      </CardContent>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Example chat</DialogTitle>
            <DialogDescription>Made-up parent. The answers go to All Enquiries, with the demo booked.</DialogDescription>
          </DialogHeader>
          <WhatsAppChat lines={[
            { from: "ace", text: previewText(body, { "1": examples[0] }), footer, buttons: quickReplies },
            { from: "parent", text: quickReplies[0] },
            ...INTEREST_CHAT,
          ]} />
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function CampaignCard({ campaign: c, busy, canSend, onOpen, onCancel, onDelete, onRetry, onChange }: {
  campaign: WhatsAppCampaign;
  busy: boolean;
  canSend: boolean;
  onOpen: () => void;
  onCancel: () => void;
  onDelete: () => void;
  onRetry: (on: boolean) => void;
  onChange: (status: "Active" | "Paused" | "Sending") => void;
}) {
  const { icon: Icon, tone, title } = TRIGGERS[c.trigger];
  const status = STATUS[c.status];
  const numbers: [string, number][] = [["Sent", c.sent], ["Delivered", c.delivered], ["Read", c.read], ["Failed", c.failed]];
  return (
    <li>
      <Card data-tone={tone} className="h-full">
        <CardContent className="flex h-full flex-col gap-4 p-5">
          <div className="flex items-start gap-3">
            <span className="tone-solid flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white"><Icon className="h-5 w-5" aria-hidden /></span>
            <div className="min-w-0 flex-1">
              <h2 className="break-words text-base font-bold">{c.name}</h2>
              <p className="text-sm text-muted-foreground">
                {c.trigger === "Once" ? audienceLabel(c) : `${title} · ${audienceLabel(c)}`}
              </p>
              {c.scheduledAtUtc && <p className="text-xs text-muted-foreground">{formatDate(c.scheduledAtUtc, "datetime")}</p>}
            </div>
            <Badge variant={status.variant}>{status.label}</Badge>
          </div>

          <div className="tone-soft rounded-lg px-3 py-2 text-sm"><p className="line-clamp-3">{previewText(c.templateBody, c.variables)}</p></div>

          <dl className="grid grid-cols-4 gap-2 text-center">
            {numbers.map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className={`text-lg font-bold ${label === "Failed" && value > 0 ? "text-destructive" : ""}`}>{value}</dd>
              </div>
            ))}
          </dl>
          <CardAnswers campaignId={c.id} sent={c.sent} />
          {c.waiting > 0 && <p className="text-sm text-muted-foreground">{c.waiting} waiting to go out.</p>}
          {c.lastError && <InlineAlert variant="error">{waitingText(c.lastError)}</InlineAlert>}

          {c.autoRetry && c.retryable > 0 && (
            <p className="text-sm text-muted-foreground">
              {c.retryable} blocked by WhatsApp&apos;s limit per person will be tried once more{c.retryFromUtc && `, all by ${formatDate(c.retryFromUtc, "datetime")}`}.
            </p>
          )}

          <div className="mt-auto flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={onOpen}><Users className="h-4 w-4" />See people</Button>
            {(c.status === "Scheduled" || c.status === "Sending") && (
              <Button variant="outline" size="sm" onClick={onCancel}><XCircle className="h-4 w-4" />Cancel</Button>
            )}
            {c.retryable > 0 && (
              <Button variant={c.autoRetry ? "outline" : "default"} size="sm" disabled={busy || !canSend} onClick={() => onRetry(!c.autoRetry)}>
                <RotateCw className="h-4 w-4" />{c.autoRetry ? "Don't retry" : `Retry failed (${c.retryable})`}
              </Button>
            )}
            {c.lastError && (c.status === "Sending" || c.status === "Active") && (
              <Button size="sm" disabled={busy || !canSend} onClick={() => onChange("Sending")}><RotateCw className="h-4 w-4" />Try again now</Button>
            )}
            {c.status === "Active" && (
              <Button variant="outline" size="sm" disabled={busy} onClick={() => onChange("Paused")}><Pause className="h-4 w-4" />Pause</Button>
            )}
            {c.status === "Paused" && (
              <Button size="sm" disabled={busy || !canSend} onClick={() => onChange("Active")}><Play className="h-4 w-4" />Switch on</Button>
            )}
            {(c.status === "Completed" || c.status === "Cancelled" || c.status === "Paused") && (
              <Button variant="outline" size="sm" onClick={onDelete}><Trash2 className="h-4 w-4" />Delete</Button>
            )}
          </div>
        </CardContent>
      </Card>
    </li>
  );
}

/** A quick look at what people actually said, right on the card - no need to open "See people" for that. */
function CardAnswers({ campaignId, sent }: { campaignId: string; sent: number }) {
  const { data } = useApiData<CampaignMessage[]>(
    () => (sent > 0 ? getCampaignMessages(campaignId) : Promise.resolve([])),
    DEMO_MESSAGES,
    [],
  );
  const answered = data.filter((m) => m.responseAnswers);
  if (answered.length === 0) return null;
  // Columns are whatever labels actually show up, in the order they're first seen - not fixed to one template's questions.
  const labels: string[] = [];
  for (const m of answered) for (const label of Object.keys(m.responseAnswers!)) if (!labels.includes(label)) labels.push(label);
  const shown = answered.slice(0, 5);
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            {labels.map((label) => <TableHead key={label}>{label}</TableHead>)}
          </TableRow>
        </TableHeader>
        <TableBody>
          {shown.map((m) => (
            <TableRow key={m.id}>
              <TableCell className="font-medium">{m.name}</TableCell>
              {labels.map((label) => <TableCell key={label}>{m.responseAnswers?.[label] ?? "—"}</TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {answered.length > 5 && <p className="p-2 text-xs text-muted-foreground">+{answered.length - 5} more - see people for all of them.</p>}
    </div>
  );
}

const COLUMNS: DataTableColumn<CampaignMessage>[] = [
  { key: "name", header: "Name", render: (m) => m.name, accessor: (m) => m.name, sortable: true },
  { key: "phone", header: "Number", render: (m) => (m.phone ? `+${m.phone}` : "—") },
  {
    key: "status", header: "Status", accessor: (m) => m.status, sortable: true,
    render: (m) => (
      <div>
        <Badge variant={MESSAGE_STATUS[m.status].variant}>{MESSAGE_STATUS[m.status].label}</Badge>
        {m.interested && <Badge className="ml-1.5" variant="warning">Interested</Badge>}
        {m.error && <p className="mt-1 max-w-[18rem] text-xs text-muted-foreground">{failureText(m.error)}</p>}
      </div>
    ),
  },
  {
    key: "response", header: "Their answers",
    render: (m) => {
      const entries = m.responseAnswers ? Object.entries(m.responseAnswers) : [];
      return entries.length > 0
        ? (
          <div className="flex max-w-xs flex-wrap gap-1.5">
            {entries.map(([label, value]) => (
              <span
                key={label}
                className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground/80"
              >
                <span className="text-muted-foreground">{label}:</span> {value}
              </span>
            ))}
          </div>
        )
        : <span className="text-muted-foreground">—</span>;
    },
  },
  { key: "sent", header: "Sent", render: (m) => (m.sentAtUtc ? formatDate(m.sentAtUtc, "datetime") : "—") },
];

function CampaignDialog({ campaign, onClose }: { campaign: WhatsAppCampaign | null; onClose: () => void }) {
  return (
    <Dialog open={!!campaign} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-5xl grid-cols-[minmax(0,1fr)]">
        <DialogHeader>
          <DialogTitle>{campaign?.name}</DialogTitle>
          <DialogDescription>Who got this message and what happened to it.{campaign && campaign.total > 1000 ? " Showing the latest 1,000." : ""}</DialogDescription>
        </DialogHeader>
        {campaign && <MessageTable key={campaign.id} id={campaign.id} />}
      </DialogContent>
    </Dialog>
  );
}

const COMPLIANCE_COLUMNS: DataTableColumn<ComplianceLogEntry>[] = [
  { key: "campaignName", header: "Campaign", render: (l) => l.campaignName, accessor: (l) => l.campaignName, sortable: true },
  { key: "audience", header: "Sent to", render: (l) => <>{l.audience}{l.audienceSize > 0 && <span className="text-muted-foreground"> ({l.audienceSize})</span>}</> },
  { key: "template", header: "Template", render: (l) => <>{l.templateName.replace(/_/g, " ")} <Badge variant="muted">{l.templateCategory.toLowerCase()}</Badge></> },
  {
    key: "consent", header: "Consent", accessor: (l) => (l.consentConfirmed ? 1 : 0), sortable: true,
    render: (l) => <Badge variant={l.consentConfirmed ? "success" : "destructive"}>{l.consentConfirmed ? "Confirmed" : "Not confirmed"}</Badge>,
  },
  { key: "createdBy", header: "By", render: (l) => l.createdByName ?? "—" },
  { key: "createdAt", header: "When", accessor: (l) => l.createdAtUtc, sortable: true, render: (l) => formatDate(l.createdAtUtc, "datetime") },
];

/** Proof, for every batch sent, that an admin confirmed consent first — and who, when and to how many. */
function ComplianceLog() {
  const { data, loading, error, reload } = useApiData<ComplianceLogEntry[]>(getComplianceLog, DEMO_COMPLIANCE_LOG, []);
  return (
    <DataTable
      data={data}
      columns={COMPLIANCE_COLUMNS}
      rowKey={(l) => l.id}
      loading={loading}
      error={error}
      onRetry={reload}
      searchPlaceholder="Search by campaign…"
      searchFn={(l, q) => l.campaignName.toLowerCase().includes(q.toLowerCase())}
      emptyTitle="Nothing sent yet"
      emptyDescription="Every batch you send is logged here, with proof that consent was confirmed first."
    />
  );
}

const PEOPLE_FILTERS: { key: string; label: string; match: (m: CampaignMessage) => boolean }[] = [
  { key: "all", label: "All", match: () => true },
  { key: "waiting", label: "Waiting", match: (m) => m.status === "Pending" || m.status === "Sending" },
  { key: "sent", label: "Sent", match: (m) => m.status === "Sent" },
  { key: "delivered", label: "Delivered", match: (m) => m.status === "Delivered" },
  { key: "read", label: "Read", match: (m) => m.status === "Read" },
  { key: "failed", label: "Failed", match: (m) => m.status === "Failed" },
  { key: "skipped", label: "Left out", match: (m) => m.status === "Skipped" },
  { key: "interested", label: "Interested", match: (m) => m.interested },
];

function MessageTable({ id }: { id: string }) {
  const { data, loading, error, reload } = useApiData(() => getCampaignMessages(id), DEMO_MESSAGES);
  const [filter, setFilter] = useState(PEOPLE_FILTERS[0]);
  const [query, setQuery] = useState("");
  const text = query.trim().toLowerCase();
  const rows = data.filter((m) => filter.match(m) && `${m.name} +${m.phone}`.toLowerCase().includes(text));
  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
        {PEOPLE_FILTERS.map((f) => {
          const count = data.filter(f.match).length;
          return (
            <Button
              key={f.key}
              variant="outline"
              size="sm"
              aria-pressed={f === filter}
              disabled={count === 0 && f !== filter}
              onClick={() => setFilter(f)}
            >
              {f.label} ({count.toLocaleString("en-IN")})
            </Button>
          );
        })}
      </div>
      {/* A new key per filter, so each one opens on its first page. */}
      <DataTable
        key={filter.key}
        data={rows}
        columns={COLUMNS}
        rowKey={(m) => m.id}
        loading={loading}
        error={error}
        onRetry={reload}
        pageSize={25}
        scrollRows
        searchPlaceholder="Search by name or number…"
        searchQuery={query}
        onSearchChange={setQuery}
        emptyTitle="Nobody yet"
        emptyDescription="People show here once messages start going out."
      />
    </div>
  );
}
