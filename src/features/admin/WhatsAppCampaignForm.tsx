import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowLeft, Check, ChevronDown, Loader2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { InlineAlert } from "@/components/InlineAlert";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiEnabled, userMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useApiData } from "@/api/hooks";
import { listBatches } from "@/api/batches";
import type { LeadStatus } from "@/api/leads";
import { BATCHES } from "@/data/batches";
import {
  countAudience,
  createCampaign,
  getLeadGroups,
  getTemplates,
  type AudienceChoice,
  type AudienceCount,
  type CampaignAudience,
  type CampaignTrigger,
} from "@/api/whatsappCampaigns";
import { WhatsAppChat } from "./WhatsAppChat";
import { INTEREST_CHAT, AUDIENCES, DEMO_GROUPS, DEMO_TEMPLATES, LEAD_STATUSES, TRIGGERS, demoCount, previewText, tokensFor, unknownTokens } from "./whatsappCampaignShared";

const DEMO_BATCHES = BATCHES.map((b) => ({ id: b.id, name: b.name }));
const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;

/**
 * Starting point only: Meta's own per-message rate depends on category, country and changes over time,
 * and isn't exposed by any API this app calls, so this can't be fetched automatically. Editable below so
 * whoever is sending can put in today's real rate from WhatsApp Manager's billing page before relying on it.
 */
const DEFAULT_RATE = { MARKETING: "0.78", UTILITY: "0.12", AUTHENTICATION: "0.12", SERVICE: "0" } as const;

/** Matches the server's MaxSplitBatches: how many batches of maxBatchRecipients an audience may be split into. */
const MAX_SPLIT_BATCHES = 20;
/** Matches the server's MinutesBetweenSplitBatches. */
const MINUTES_BETWEEN_SPLIT_BATCHES = 30;

/** The compose page for a single send or an automation. */
export function WhatsAppCampaignForm({ askDetails = false, canReceive, onClose, onCreated, onNewTemplate }: {
  askDetails?: boolean;
  /** Replies reach the ERP: the webhook is connected. */
  canReceive: boolean;
  onClose: () => void;
  onCreated: (trigger: CampaignTrigger) => void;
  onNewTemplate: () => void;
}) {
  const { toast } = useToast();
  const [trigger, setTrigger] = useState<CampaignTrigger>("Once");
  const [name, setName] = useState("");
  const [audience, setAudience] = useState<CampaignAudience>("ActiveParents");
  const [batchId, setBatchId] = useState("");
  const [leadStatus, setLeadStatus] = useState<LeadStatus | "open">("open");
  const [leadGroups, setLeadGroups] = useState<string[]>([]);
  const [templateKey, setTemplateKey] = useState("");
  const [variables, setVariables] = useState<Record<string, string>>({});
  const [offset, setOffset] = useState("0");
  const [later, setLater] = useState(false);
  const [sendAt, setSendAt] = useState("");
  const [wantsDetails, setWantsDetails] = useState(askDetails && canReceive);
  const [consent, setConsent] = useState(false);
  const [autoRetry, setAutoRetry] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [rate, setRate] = useState<string>(DEFAULT_RATE.MARKETING);

  const { data: allTemplates, loading: templatesLoading, error: templatesError, reload: reloadTemplates } = useApiData(getTemplates, DEMO_TEMPLATES);
  const { data: batches, error: batchesError, reload: reloadBatches } = useApiData(
    () => listBatches().then((list) => list.filter((b) => b.status === "Active").map((b) => ({ id: b.id, name: b.name }))),
    DEMO_BATCHES
  );

  const { data: groups, error: groupsError, reload: reloadGroups } = useApiData(getLeadGroups, DEMO_GROUPS);

  const templates = allTemplates.filter((t) => t.status === "APPROVED");
  const info = TRIGGERS[trigger];
  const once = trigger === "Once";
  const template = templates.find((t) => `${t.name}|${t.language}` === templateKey);
  const canAsk = once || trigger === "NewLead";
  const asksDetails = canAsk && wantsDetails;
  const tokens = tokensFor(trigger, audience);
  const choice = useMemo<AudienceChoice | null>(() => {
    if (!once || (audience === "Batch" && !batchId)) return null;
    return {
      audience,
      batchId: audience === "Batch" ? batchId : undefined,
      leadStatus: audience === "Leads" && leadStatus !== "open" ? leadStatus : undefined,
      leadGroup: audience === "Leads" && leadGroups.length > 0 ? leadGroups.join("; ") : undefined,
    };
  }, [once, audience, batchId, leadStatus, leadGroups]);
  const { count, error: countError, retry } = useAudienceCount(choice);

  useEffect(() => {
    if (template) setRate(DEFAULT_RATE[template.category as keyof typeof DEFAULT_RATE] ?? DEFAULT_RATE.MARKETING);
  }, [template?.category]);

  const badVariable = template?.variables.find((key) => unknownTokens(variables[key] ?? "", trigger, audience).length > 0);
  const offsetNumber = offset.trim() === "" ? NaN : Number(offset);
  const problem =
    !name.trim() ? "Give it a name."
    : once && !choice ? "Choose a batch."
    : once && countError ? "The people could not be counted."
    : once && !count ? "Counting people…"
    : once && count?.willReceive === 0 ? "Nobody in this group can get the message."
    : once && count && count.willReceive > count.maxBatchRecipients * MAX_SPLIT_BATCHES ? `This would reach ${count.willReceive} people, too many even split into batches of ${count.maxBatchRecipients}. Choose a smaller group.`
    : !template ? "Choose a message template."
    : asksDetails && template.quickReplies.length < 2 ? "To ask for details, choose a template with two buttons: the first Yes, the second No."
    : template.variables.some((key) => !variables[key]?.trim()) ? "Fill in every blank in the message."
    : badVariable ? `Remove the detail that does not fit from blank ${badVariable}.`
    : info.timing && !(Number.isInteger(offsetNumber) && offsetNumber >= info.timing.min && offsetNumber <= info.timing.max) ? `Choose a timing from ${info.timing.min} to ${info.timing.max}.`
    : once && later && !(new Date(sendAt).getTime() > Date.now()) ? "Choose a time in the future."
    : !consent ? "Tick the box to confirm these people agreed."
    : null;

  function chooseTrigger(next: CampaignTrigger) {
    setTrigger(next);
    setOffset(String(TRIGGERS[next].timing?.start ?? 0));
  }

  function chooseTemplate(key: string) {
    setTemplateKey(key);
    const chosen = templates.find((t) => `${t.name}|${t.language}` === key);
    // The first blank is nearly always the greeting.
    setVariables(chosen?.variables.length ? { [chosen.variables[0]]: "{parent_name}" } : {});
  }

  async function create() {
    if (!template) return;
    if (apiEnabled()) {
      await createCampaign({
        name: name.trim(),
        trigger,
        templateName: template.name,
        templateLanguage: template.language,
        variables: Object.fromEntries(template.variables.map((key) => [key, variables[key].trim()])),
        ...(once && choice ? choice : {}),
        offset: once ? 0 : offsetNumber,
        asksDetails,
        autoRetry: once && autoRetry,
        scheduledAtUtc: once && later ? new Date(sendAt).toISOString() : undefined,
        consentConfirmed: consent,
      });
    }
    toast({
      variant: "success",
      title: once ? (later ? "Campaign scheduled" : "Campaign started") : "Automation switched on",
      description: apiEnabled() ? undefined : "Demo only: nothing was sent.",
    });
    onCreated(trigger);
  }

  const splitBatches = count ? Math.ceil(count.willReceive / count.maxBatchRecipients) : 1;
  const splitNote = splitBatches > 1
    ? ` Split into ${splitBatches} batches of up to ${count?.maxBatchRecipients}, ${MINUTES_BETWEEN_SPLIT_BATCHES} minutes apart, so nobody gets it twice.`
    : "";
  const action = !once ? "Switch on" : later ? "Schedule" : "Send now";
  return (
    <div>
      <PageHeader
        title="New WhatsApp message"
        description="Choose when it goes out, who gets it and what it says."
        actions={<Button variant="outline" onClick={onClose}><ArrowLeft className="h-4 w-4" />Back</Button>}
      />
      <form
        className="grid gap-5 lg:grid-cols-3"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (!problem) setConfirming(true);
        }}
      >
        <div className="flex flex-col gap-5 lg:col-span-2">
          <Step number={1} title="When should it go out?">
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Kind of message">
              {(Object.keys(TRIGGERS) as CampaignTrigger[]).map((key) => {
                const { title, hint, icon: Icon, tone } = TRIGGERS[key];
                const chosen = key === trigger;
                return (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={chosen}
                    data-tone={tone}
                    onClick={() => chooseTrigger(key)}
                    className={cn(
                      "relative flex items-start gap-3 rounded-xl border-2 p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      chosen ? "tone-soft border-[var(--tone-b)]" : "border-border hover:border-[var(--tone-b)]"
                    )}
                  >
                    <span className="tone-solid flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"><Icon className="h-5 w-5" /></span>
                    <span className="min-w-0 pr-5">
                      <span className="block text-sm font-bold">{title}</span>
                      <span className="mt-0.5 block text-xs">{hint}</span>
                    </span>
                    {chosen && <Check className="absolute right-3 top-3 h-4 w-4" aria-hidden />}
                  </button>
                );
              })}
            </div>
            {info.timing && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Label htmlFor="wc-offset">{info.timing.before}</Label>
                <Input id="wc-offset" type="number" className="w-24" min={info.timing.min} max={info.timing.max} value={offset}
                  aria-describedby="wc-offset-unit" onChange={(e) => setOffset(e.target.value)} />
                <span id="wc-offset-unit">{info.timing.after}</span>
              </div>
            )}
            {once && (
              <div className="flex flex-wrap items-end gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="wc-when">Time</Label>
                  <Select value={later ? "later" : "now"} onValueChange={(v) => setLater(v === "later")}>
                    <SelectTrigger id="wc-when" className="w-44"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="now">Send now</SelectItem>
                      <SelectItem value="later">Send later</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {later && (
                  <div className="grid gap-1.5">
                    <Label htmlFor="wc-at">Date and time (this computer's clock)</Label>
                    <Input id="wc-at" type="datetime-local" value={sendAt} onChange={(e) => setSendAt(e.target.value)} />
                  </div>
                )}
              </div>
            )}
          </Step>

          <Step number={2} title={once ? "Name it and choose who gets it" : "Name it"}>
            <div className="grid gap-1.5">
              <Label htmlFor="wc-name">Name (only your team sees it)</Label>
              <Input id="wc-name" maxLength={100} value={name} placeholder={once ? "e.g. New Year holiday notice" : `e.g. ${info.title}`} onChange={(e) => setName(e.target.value)} />
            </div>
            {once && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="wc-audience">Send to</Label>
                  <Select value={audience} onValueChange={(v) => setAudience(v as CampaignAudience)}>
                    <SelectTrigger id="wc-audience"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(AUDIENCES).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                {audience === "Batch" && (
                  <div className="grid gap-1.5">
                    <Label htmlFor="wc-batch">Batch</Label>
                    <Select value={batchId} onValueChange={setBatchId}>
                      <SelectTrigger id="wc-batch"><SelectValue placeholder="Choose a batch" /></SelectTrigger>
                      <SelectContent>{batches.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                )}
                {audience === "Leads" && (
                  <div className="grid gap-1.5">
                    <Label htmlFor="wc-group">Lead group</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          id="wc-group"
                          type="button"
                          variant="outline"
                          className="justify-between font-normal"
                        >
                          <span className="truncate">
                            {leadGroups.length === 0
                              ? "All groups"
                              : leadGroups.length === 1
                              ? leadGroups[0]
                              : `${leadGroups.length} groups selected`}
                          </span>
                          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-72 p-1" align="start">
                        <button
                          type="button"
                          className={cn(
                            "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent",
                            leadGroups.length === 0 && "font-medium"
                          )}
                          onClick={() => setLeadGroups([])}
                        >
                          <Check className={cn("h-4 w-4", leadGroups.length !== 0 && "opacity-0")} />
                          All groups
                        </button>
                        <div className="max-h-64 overflow-y-auto">
                          {groups.map((g) => {
                            const checked = leadGroups.includes(g.name);
                            return (
                              <label
                                key={g.name}
                                className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent"
                              >
                                <Checkbox
                                  checked={checked}
                                  onCheckedChange={(value) =>
                                    setLeadGroups((prev) =>
                                      value ? [...prev, g.name] : prev.filter((name) => name !== g.name)
                                    )
                                  }
                                />
                                <span className="flex-1 truncate">
                                  {g.name} <span className="text-muted-foreground">({g.leads})</span>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                )}
                {audience === "Leads" && (
                  <div className="grid gap-1.5">
                    <Label htmlFor="wc-lead">Lead stage</Label>
                    <Select value={leadStatus} onValueChange={(v) => setLeadStatus(v as LeadStatus | "open")}>
                      <SelectTrigger id="wc-lead"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="open">All open leads</SelectItem>
                        {LEAD_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            )}
            {audience === "Batch" && once && batchesError && <RetryAlert text={`Couldn't load the batches. ${batchesError}`} onRetry={reloadBatches} />}
            {audience === "Leads" && once && groupsError && <RetryAlert text={`Couldn't load the lead groups. ${groupsError}`} onRetry={reloadGroups} />}
            {countError && <RetryAlert text={`Couldn't count the people. ${countError}`} onRetry={retry} />}
            {choice && !countError && <CountLine count={count} />}
          </Step>

          <Step number={3} title="Choose the message">
            <p className="text-sm text-muted-foreground">
              WhatsApp only allows messages that Meta has approved.{" "}
              <button type="button" className="font-semibold text-primary underline" onClick={onNewTemplate}>Make a new template</button>
            </p>
            {templatesError && <RetryAlert text={templatesError} onRetry={reloadTemplates} />}
            {templatesLoading && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Loading templates" />}
            {!templatesLoading && !templatesError && templates.length === 0 && (
              <InlineAlert variant="warning">You have no approved templates yet. Make one first; Meta usually answers within a day.</InlineAlert>
            )}
            {templates.length > 0 && (
              <div className="grid gap-1.5">
                <Label htmlFor="wc-template">Template</Label>
                <Select value={templateKey} onValueChange={chooseTemplate}>
                  <SelectTrigger id="wc-template"><SelectValue placeholder="Choose a template" /></SelectTrigger>
                  <SelectContent>
                    {templates.map((t) => (
                      <SelectItem key={`${t.name}|${t.language}`} value={`${t.name}|${t.language}`} disabled={!!t.problem}>
                        {t.name.replace(/_/g, " ")} ({t.language}){t.problem ? ` · ${t.problem}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {template?.variables.map((key) => {
              const wrong = unknownTokens(variables[key] ?? "", trigger, audience);
              return (
                <div key={key} className="grid gap-1.5">
                  <Label htmlFor={`wc-var-${key}`}>Blank {`{{${key}}}`}</Label>
                  <Input id={`wc-var-${key}`} maxLength={300} value={variables[key] ?? ""} placeholder="Type text, or pick a detail below"
                    onChange={(e) => setVariables({ ...variables, [key]: e.target.value })} />
                  <div className="flex flex-wrap gap-1.5">
                    {tokens.map((token) => (
                      <button key={token.key} type="button" data-tone={info.tone}
                        className="tone-soft rounded-full px-3 py-2 text-xs font-semibold sm:px-2.5 sm:py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        aria-label={`Add ${token.label} to blank ${key}`}
                        onClick={() => setVariables({ ...variables, [key]: `${variables[key] ?? ""}{${token.key}}`.slice(0, 300) })}>
                        + {token.label}
                      </button>
                    ))}
                  </div>
                  {wrong.length > 0 && <p role="alert" className="text-sm font-medium text-destructive">{`{${wrong[0]}}`} is not available for this kind of message. Remove it.</p>}
                </div>
              );
            })}
            {canAsk && (
              <div className="tone-soft flex items-start gap-2.5 rounded-xl p-3.5" data-tone={5}>
                <Checkbox id="wc-details" className="mt-0.5" checked={wantsDetails} disabled={!canReceive} aria-describedby="wc-details-hint" onCheckedChange={(v) => setWantsDetails(v === true)} />
                <div>
                  <Label htmlFor="wc-details" className="font-bold leading-snug">When they tap Yes, ask for their name and details</Label>
                  <p id="wc-details-hint" className="mt-1 text-xs">
                    {canReceive
                      ? "WhatsApp asks for their name, the child's name and age, the course and a demo time. It books the demo and saves everything in All Enquiries. The template's first button must mean Yes and the second No. Buttons that say Book Demo, Call Me or Not Interested work in any place."
                      : "Connect the webhook on the WhatsApp Bot screen first, so the answers can reach you."}
                  </p>
                </div>
              </div>
            )}
          </Step>
        </div>

        <div className="flex flex-col gap-5 lg:sticky lg:top-4 lg:self-start">
          <Card>
            <CardHeader><CardTitle className="text-base">Preview</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="max-h-[28rem] overflow-y-auto rounded-2xl" tabIndex={0} role="region" aria-label="Message preview">
                <WhatsAppChat testId="wa-preview" lines={[
                  { from: "ace", text: template ? previewText(template.body, variables) : "Your message will show here.", buttons: template?.quickReplies },
                  ...(asksDetails ? [{ from: "parent" as const, text: template?.quickReplies[0] ?? "Yes" }, ...INTEREST_CHAT] : []),
                ]} />
              </div>
              {template && (
                <div className="text-xs text-muted-foreground">
                  Shown with sample details. <Badge variant="muted">{template.category.toLowerCase()}</Badge>
                </div>
              )}
              {template && once && choice && (
                <div className="grid gap-1.5 rounded-lg border border-border p-3">
                  <Label htmlFor="wc-rate" className="text-xs">Estimated cost</Label>
                  <div className="flex flex-wrap items-center gap-1.5 text-sm">
                    <span>₹</span>
                    <Input id="wc-rate" type="number" min="0" step="0.01" inputMode="decimal"
                      className="h-8 w-20" value={rate} onChange={(e) => setRate(e.target.value)} aria-label="Rate per message, in rupees" />
                    <span className="text-muted-foreground">per message × {count?.willReceive ?? 0} recipients</span>
                    <span className="text-muted-foreground">≈</span>
                    <strong>₹{((Number(rate) || 0) * (count?.willReceive ?? 0)).toLocaleString("en-IN", { maximumFractionDigits: 2 })}</strong>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    A starting point, not Meta's real rate: check WhatsApp Manager's billing page for today's rate and type it in above.
                  </p>
                </div>
              )}
              {once && (
                <div className="flex items-start gap-2.5">
                  <Checkbox id="wc-retry" className="mt-0.5" checked={autoRetry} aria-describedby="wc-retry-hint" onCheckedChange={(v) => setAutoRetry(v === true)} />
                  <div>
                    <Label htmlFor="wc-retry" className="font-normal leading-snug">Try once more after 24 hours for people WhatsApp blocks</Label>
                    <p id="wc-retry-hint" className="mt-1 text-xs text-muted-foreground">
                      WhatsApp limits how many offers one person gets from all businesses. Switch this off if the message will be out of date by then.
                    </p>
                  </div>
                </div>
              )}
              <div className="flex items-start gap-2.5">
                <Checkbox id="wc-consent" className="mt-0.5" checked={consent} onCheckedChange={(v) => setConsent(v === true)} />
                <Label htmlFor="wc-consent" className="font-normal leading-snug">These people agreed to get WhatsApp messages from ACE Education.</Label>
              </div>
              <Button type="submit" disabled={!!problem} aria-describedby="wc-problem">
                <info.icon className="h-4 w-4" />
                {action}
              </Button>
              <p id="wc-problem" className="text-xs text-muted-foreground" aria-live="polite">{problem ?? "Meta charges for each message delivered."}</p>
            </CardContent>
          </Card>
        </div>
      </form>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={once ? (later ? "Schedule this campaign?" : `Send to ${people(count?.willReceive ?? 0)} now?`) : "Switch on this automation?"}
        description={
          once
            ? later
              ? `It goes to about ${people(count?.willReceive ?? 0)} on ${sendAt ? new Date(sendAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : ""}${splitNote}. The list is read again at that time. You can cancel before then.`
              : `Messages that have gone out cannot be taken back. Meta charges for each one delivered.${splitNote}`
            : "It keeps sending by itself until you pause it. Meta charges for each message delivered."
        }
        confirmLabel={action}
        onConfirm={create}
      />
    </div>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2.5 text-base">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-sm text-primary-foreground">{number}</span>
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  );
}

function RetryAlert({ text, onRetry }: { text: string; onRetry: () => void }) {
  return (
    <InlineAlert variant="error">
      {text}{" "}
      <button type="button" className="underline" onClick={onRetry}>Retry</button>
    </InlineAlert>
  );
}

function CountLine({ count }: { count: AudienceCount | null }) {
  if (!count) return <p className="text-sm text-muted-foreground">Counting people…</p>;
  const left = [
    count.noValidPhone && `${count.noValidPhone} without a valid number`,
    count.optedOut && `${count.optedOut} replied STOP`,
    count.sameNumber && `${count.sameNumber} sharing a number`,
  ].filter(Boolean);
  const batches = Math.ceil(count.willReceive / count.maxBatchRecipients);
  const over = batches > 1;
  const tooMany = batches > MAX_SPLIT_BATCHES;
  return (
    <p className="text-sm" aria-live="polite">
      <strong className={tooMany ? "text-destructive" : undefined}>{people(count.willReceive)}</strong> will get this message.
      {left.length > 0 && <span className="text-muted-foreground"> Left out: {left.join(", ")}.</span>}
      {tooMany
        ? <span className="font-medium text-destructive"> That is too many even split into batches of {count.maxBatchRecipients}; choose a smaller group.</span>
        : over
        ? <span className="text-muted-foreground"> Over the limit of {count.maxBatchRecipients} per campaign, so it will send as {batches} batches, {MINUTES_BETWEEN_SPLIT_BATCHES} minutes apart.</span>
        : <span className="text-muted-foreground"> Limit per campaign: {count.maxBatchRecipients}.</span>}
    </p>
  );
}

/** Who a single send would reach, counted by the server with the same rule the send uses. */
function useAudienceCount(choice: AudienceChoice | null) {
  const [count, setCount] = useState<AudienceCount | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setCount(null);
    setError(null);
    if (!choice) return;
    if (!apiEnabled()) {
      setCount(demoCount(choice));
      return;
    }
    let stale = false;
    countAudience(choice)
      .then((result) => !stale && setCount(result))
      .catch((err: unknown) => !stale && setError(userMessage(err, "Please try again.")));
    return () => {
      stale = true;
    };
  }, [choice, attempt]);
  return { count, error, retry: () => setAttempt((n) => n + 1) };
}
