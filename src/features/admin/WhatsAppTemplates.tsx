import { useState, type FormEvent } from "react";
import { ArrowLeft, FileText, Loader2, Plus, RefreshCw, Send } from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { InlineAlert } from "@/components/InlineAlert";
import { PageHeader } from "@/components/PageHeader";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiEnabled } from "@/lib/api";
import { useApiData } from "@/api/hooks";
import { getTemplates, submitTemplate, type NewTemplate } from "@/api/whatsappCampaigns";
import { WhatsAppChat } from "./WhatsAppChat";
import { DEMO_TEMPLATES, STARTERS, blanksIn, previewText, templateName, templateProblem } from "./whatsappCampaignShared";

const STATUS: Record<string, { label: string; variant: BadgeProps["variant"] }> = {
  APPROVED: { label: "Approved", variant: "success" },
  PENDING: { label: "Waiting for Meta", variant: "warning" },
  IN_APPEAL: { label: "Being checked again", variant: "warning" },
  REJECTED: { label: "Rejected", variant: "destructive" },
  PAUSED: { label: "Paused by Meta", variant: "destructive" },
  DISABLED: { label: "Stopped by Meta", variant: "destructive" },
};

const words = (text: string) => text.replace(/_/g, " ").toLowerCase();

/** Every template with Meta's answer. */
export function WhatsAppTemplateList() {
  const { data, loading, error, reload } = useApiData(getTemplates, DEMO_TEMPLATES);
  if (error) return <ErrorState title="Couldn't load the templates" description={error} onRetry={reload} />;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Meta checks every new template. Only approved ones can be sent.</p>
        <Button variant="outline" size="sm" onClick={reload} disabled={loading}><RefreshCw className="h-4 w-4" />Check status</Button>
      </div>
      {loading && data.length === 0 ? (
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Loading" />
      ) : data.length === 0 ? (
        <EmptyState icon={FileText} title="No templates yet" description="Make your first one from a ready example. Meta usually answers within a day." />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((t, index) => {
            const status = STATUS[t.status] ?? { label: words(t.status), variant: "muted" as const };
            return (
              <li key={`${t.name}|${t.language}`}>
                <Card data-tone={index % 6} className="h-full">
                  <CardContent className="flex h-full flex-col gap-3 p-5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="min-w-0 break-words text-base font-bold first-letter:uppercase">{words(t.name)}</h2>
                      <Badge variant={status.variant} className="shrink-0">{status.label}</Badge>
                    </div>
                    <p className="tone-soft whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-sm">{t.body || "No text"}</p>
                    {t.quickReplies.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">{t.quickReplies.map((b) => <Badge key={b} variant="outline">{b}</Badge>)}</div>
                    )}
                    {t.rejectedReason && <InlineAlert variant="error">Meta&apos;s reason: {words(t.rejectedReason)}. Change the words and send it again with a new name.</InlineAlert>}
                    {t.status === "APPROVED" && t.problem && <InlineAlert variant="warning">{t.problem}</InlineAlert>}
                    <p className="mt-auto text-xs text-muted-foreground">{words(t.category)} · {t.language === "hi" ? "Hindi" : t.language.startsWith("en") ? "English" : t.language}</p>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Writes a new template and sends it to Meta for approval. */
export function WhatsAppTemplateForm({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { toast } = useToast();
  const [draft, setDraft] = useState<NewTemplate>({ ...STARTERS[0].template });
  const [title, setTitle] = useState(STARTERS[0].title);
  const [confirming, setConfirming] = useState(false);

  const blanks = blanksIn(draft.body);
  const buttons = draft.quickReplies.map((b) => b.trim()).filter(Boolean);
  const request: NewTemplate = {
    ...draft,
    name: templateName(title),
    body: draft.body.trim(),
    examples: blanks.map((_, i) => draft.examples[i]?.trim() ?? ""),
    footer: draft.footer?.trim() || undefined,
    quickReplies: buttons,
  };
  const problem = templateProblem(request);
  const set = (change: Partial<NewTemplate>) => setDraft((d) => ({ ...d, ...change }));

  async function submit() {
    if (apiEnabled()) await submitTemplate(request);
    toast({
      variant: "success",
      title: apiEnabled() ? "Sent to Meta for approval" : "Demo only",
      description: apiEnabled() ? "Meta usually answers within a day. Press Check status to see it." : "Nothing was sent to Meta.",
    });
    onCreated();
  }

  return (
    <div>
      <PageHeader title="New template" description="Write the message once. After Meta approves it, you can use it in campaigns and automations."
        actions={<Button variant="outline" onClick={onClose}><ArrowLeft className="h-4 w-4" />Back</Button>} />
      <form
        className="grid gap-5 lg:grid-cols-3"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (!problem) setConfirming(true);
        }}
      >
        <div className="flex flex-col gap-5 lg:col-span-2">
          <Card>
            <CardHeader><CardTitle className="text-base">Start from a ready example</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {STARTERS.map((s, index) => (
                <button key={s.title} type="button" data-tone={index}
                  onClick={() => { setTitle(s.title); setDraft({ ...s.template }); }}
                  className="tone-soft rounded-full px-3.5 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  {s.title}
                </button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Your message</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="wt-name">Template name (parents do not see it)</Label>
                <Input id="wt-name" maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="grid gap-1.5">
                  <Label htmlFor="wt-kind">Kind</Label>
                  <Select value={draft.category} onValueChange={(v) => set({ category: v as NewTemplate["category"] })}>
                    <SelectTrigger id="wt-kind"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UTILITY">Reminder or notice (utility)</SelectItem>
                      <SelectItem value="MARKETING">Offer or invitation (marketing)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="wt-language">Language</Label>
                  <Select value={draft.language} onValueChange={(v) => set({ language: v as NewTemplate["language"] })}>
                    <SelectTrigger id="wt-language"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="en">English</SelectItem>
                      <SelectItem value="hi">Hindi</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="wt-body">Message</Label>
                  <Button type="button" variant="outline" size="sm" onClick={() => set({ body: `${draft.body.trimEnd()} {{${blanks.length + 1}}} ` })}>
                    <Plus className="h-4 w-4" />Add blank
                  </Button>
                </div>
                <Textarea id="wt-body" rows={6} maxLength={1024} value={draft.body} aria-describedby="wt-body-hint" onChange={(e) => set({ body: e.target.value })} />
                <p id="wt-body-hint" className="text-xs text-muted-foreground">A blank like {"{{1}}"} changes for each parent, such as their name or fee.</p>
              </div>
              {blanks.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {blanks.map((key, i) => (
                    <div key={key} className="grid gap-1.5">
                      <Label htmlFor={`wt-example-${key}`}>Example for {`{{${key}}}`}</Label>
                      <Input id={`wt-example-${key}`} maxLength={300} value={draft.examples[i] ?? ""} placeholder="Made up, not a real parent"
                        onChange={(e) => set({ examples: blanks.map((_, j) => (j === i ? e.target.value : draft.examples[j] ?? "")) })} />
                    </div>
                  ))}
                </div>
              )}
              <div className="grid gap-1.5">
                <Label htmlFor="wt-footer">Small text at the bottom (optional)</Label>
                <Input id="wt-footer" maxLength={60} value={draft.footer ?? ""} onChange={(e) => set({ footer: e.target.value })} />
              </div>
              <fieldset className="grid gap-1.5">
                <legend className="mb-1.5 text-sm font-medium">Buttons (optional)</legend>
                <div className="grid gap-3 sm:grid-cols-3">
                  {[0, 1, 2].map((i) => (
                    <Input key={i} aria-label={`Button ${i + 1}`} maxLength={25} value={draft.quickReplies[i] ?? ""} placeholder={["e.g. Yes", "e.g. Not now", ""][i]}
                      onChange={(e) => set({ quickReplies: [0, 1, 2].map((j) => (j === i ? e.target.value : draft.quickReplies[j] ?? "")) })} />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">To ask for a parent&apos;s details and book a demo after a campaign, make the first button a Yes and the second a No.</p>
              </fieldset>
            </CardContent>
          </Card>
        </div>

        <Card className="lg:sticky lg:top-4 lg:self-start">
          <CardHeader><CardTitle className="text-base">Preview</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-4">
            <WhatsAppChat testId="wt-preview" lines={[{
              from: "ace",
              text: previewText(draft.body, Object.fromEntries(blanks.map((key, i) => [key, draft.examples[i] ?? ""]))) || "Your message will show here.",
              footer: request.footer,
              buttons,
            }]} />
            <Button type="submit" disabled={!!problem} aria-describedby="wt-problem"><Send className="h-4 w-4" />Send for approval</Button>
            <p id="wt-problem" className="text-xs text-muted-foreground" aria-live="polite">{problem ?? "Meta reads the message and the examples. No parent gets anything now."}</p>
          </CardContent>
        </Card>
      </form>
      <ConfirmDialog open={confirming} onOpenChange={setConfirming} title="Send this template to Meta?"
        description="Meta checks it before you can use it. No parent gets a message now." confirmLabel="Send for approval" onConfirm={submit} />
    </div>
  );
}
