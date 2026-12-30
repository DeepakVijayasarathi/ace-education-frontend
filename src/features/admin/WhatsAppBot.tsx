import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { ErrorState } from "@/components/ErrorState";
import { InlineAlert } from "@/components/InlineAlert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiEnabled, userMessage } from "@/lib/api";
import {
  getWhatsAppBot,
  saveWhatsAppBotSettings,
  saveWhatsAppMenuAnswer,
  type SaveWhatsAppBotSettings,
  type WhatsAppBotSettings,
  type WhatsAppMenuAnswer,
} from "@/api/whatsappBot";

const WEBHOOK_PATH = "/api/whatsapp/webhook";

/** Demo mode: sample settings, changed only in this tab. */
let demoBot: WhatsAppBotSettings = {
  isEnabled: true,
  greeting: "Hello! Welcome to ACE Education (I). How can we help you today?",
  hasVerifyToken: true,
  hasAppSecret: true,
  canSend: true,
  answers: [
    { key: "courses", title: "Courses", answer: "We teach phonics, reading, maths and more in small online groups or one to one.", isActive: true },
    { key: "timings", title: "Class timings", answer: "Group classes run from 4 PM to 8 PM. One-to-one classes run from 10 AM to 10 PM.", isActive: true },
    { key: "fees", title: "Fees", answer: "Fees depend on the course and plan. Book a call and our team will share the current details.", isActive: true },
  ],
};

const loadBot = () => (apiEnabled() ? getWhatsAppBot() : Promise.resolve(demoBot));

function saveSettings(request: SaveWhatsAppBotSettings): Promise<WhatsAppBotSettings> {
  if (apiEnabled()) return saveWhatsAppBotSettings(request);
  demoBot = {
    ...demoBot,
    isEnabled: request.isEnabled,
    greeting: request.greeting,
    hasVerifyToken: demoBot.hasVerifyToken || !!request.verifyToken,
    hasAppSecret: demoBot.hasAppSecret || !!request.appSecret,
  };
  return Promise.resolve(demoBot);
}

function saveAnswer(answer: WhatsAppMenuAnswer): Promise<WhatsAppBotSettings> {
  if (apiEnabled()) return saveWhatsAppMenuAnswer(answer);
  demoBot = { ...demoBot, answers: demoBot.answers.map((a) => (a.key === answer.key ? answer : a)) };
  return Promise.resolve(demoBot);
}

export default function WhatsAppBot() {
  const [data, setData] = useState<WhatsAppBotSettings | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    loadBot()
      .then(setData)
      .catch((err) => setError(userMessage(err, "Couldn't load the WhatsApp bot settings.")));
  }, []);

  useEffect(load, [load]);

  return (
    <div>
      <PageHeader eyebrow="Automation" title="WhatsApp Bot" description="A button menu that answers common questions, books free demo classes and takes call requests. Each chat is saved as a lead." />
      {error && <ErrorState title="Couldn't load the WhatsApp bot" description={error} onRetry={load} />}
      {!data && !error && <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-label="Loading" />}
      {data && (
        <div className="grid gap-4 lg:grid-cols-2">
          <ConnectionCard data={data} onSaved={setData} />
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Menu answers</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {data.answers.map((answer) => (
                <AnswerForm key={answer.key} saved={answer} onSaved={setData} />
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

function useSave(onSaved: (data: WhatsAppBotSettings) => void) {
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  async function save(request: () => Promise<WhatsAppBotSettings>): Promise<boolean> {
    setBusy(true);
    try {
      onSaved(await request());
      toast({ variant: "success", title: "Saved" });
      return true;
    } catch (err) {
      toast({ variant: "error", title: "Couldn't save", description: userMessage(err) });
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { busy, save };
}

function ConnectionCard({ data, onSaved }: { data: WhatsAppBotSettings; onSaved: (data: WhatsAppBotSettings) => void }) {
  const [isEnabled, setIsEnabled] = useState(data.isEnabled);
  const [greeting, setGreeting] = useState(data.greeting);
  const [verifyToken, setVerifyToken] = useState("");
  const [appSecret, setAppSecret] = useState("");
  const { busy, save } = useSave(onSaved);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (await save(() => saveSettings({ isEnabled, greeting, verifyToken, appSecret }))) {
      setVerifyToken("");
      setAppSecret("");
    }
  }

  return (
    <Card className="self-start">
      <CardHeader>
        <CardTitle className="text-base">Connection</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          {!data.canSend && (
            <InlineAlert variant="warning">
              Replies cannot be sent yet. Turn on WhatsApp under Integrations and add its phoneNumberId and accessToken.
            </InlineAlert>
          )}
          <p className="text-sm text-muted-foreground">
            In the Meta app, set the callback URL to your API address followed by <code className="break-all">{WEBHOOK_PATH}</code> and subscribe to "messages".
          </p>
          <div className="space-y-1.5">
            <Label htmlFor="wa-verify">Verify token</Label>
            <Input id="wa-verify" type="password" autoComplete="new-password" maxLength={200} value={verifyToken}
              placeholder={data.hasVerifyToken ? "Saved. Type to replace" : "Choose any long phrase"}
              onChange={(e) => setVerifyToken(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wa-secret">App secret</Label>
            <Input id="wa-secret" type="password" autoComplete="new-password" maxLength={200} value={appSecret}
              placeholder={data.hasAppSecret ? "Saved. Type to replace" : "From the Meta app's basic settings"}
              onChange={(e) => setAppSecret(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wa-greeting">Greeting shown above the menu</Label>
            <Textarea id="wa-greeting" rows={3} maxLength={1000} value={greeting} onChange={(e) => setGreeting(e.target.value)} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="wa-enabled">Bot switched on</Label>
            <Switch id="wa-enabled" checked={isEnabled} onCheckedChange={setIsEnabled} />
          </div>
          <Button type="submit" disabled={busy} className="w-full sm:w-auto">
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save connection
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function AnswerForm({ saved, onSaved }: { saved: WhatsAppMenuAnswer; onSaved: (data: WhatsAppBotSettings) => void }) {
  const [form, setForm] = useState(saved);
  const { busy, save } = useSave(onSaved);
  const id = `wa-${saved.key}`;

  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        void save(() => saveAnswer(form));
      }}
    >
      <Label htmlFor={`${id}-title`}>Menu label</Label>
      <Input id={`${id}-title`} required maxLength={24} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      <Label htmlFor={`${id}-answer`}>Answer</Label>
      <Textarea id={`${id}-answer`} required rows={3} maxLength={1000} value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Switch id={`${id}-active`} checked={form.isActive} onCheckedChange={(isActive) => setForm({ ...form, isActive })} />
          <Label htmlFor={`${id}-active`}>Show in menu</Label>
        </div>
        <Button type="submit" variant="outline" disabled={busy}>
          {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save
        </Button>
      </div>
    </form>
  );
}
