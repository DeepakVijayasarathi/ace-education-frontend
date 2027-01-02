import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ExternalLink, Loader2, MonitorPlay } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Logo } from "@/components/Logo";
import { ApiError, apiEnabled, userMessage } from "@/lib/api";
import { zoomAppLink } from "@/lib/zoomAppLink";
import {
  completeSession,
  getCompletionRequirements,
  type ApiCompletionRequirements,
  type TeacherReviewReason,
} from "@/api/sessions";
import { TEACHER_CLASS_STATUS_OPTIONS, type TeacherClassStatus } from "@/lib/teacherClassStatus";
import { classLinkJoin, saveClassLink, type ApiClassLinkJoin } from "@/api/classLinks";

const REASONS: [TeacherReviewReason, string][] = [
  ["ParentCancelled", "Parent cancelled"],
  ["WaitedForChild", "Waited for the child"],
  ["ShortDuration", "Class ran short"],
  ["Other", "Other"],
];

const SELECT = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground";

/** How often a student waiting for the link checks whether it has been added. */
const WAIT_MS = 30_000;

/**
 * The class page. Everyone is sent to the meeting link (Zoom, Google Meet, ...) the teacher or the
 * office added; the teacher keeps this page open to end the class. Without a link, staff and the
 * teacher can add it here, and a student waits for it.
 */
export default function ClassLinkGate({ home, canAddLink = false }: { home: string; canAddLink?: boolean }) {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [join, setJoin] = useState<ApiClassLinkJoin | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!apiEnabled() || !sessionId) return setJoin({ sessionId: "", url: null, isHost: false });
    setError(null);
    classLinkJoin(sessionId)
      .then((result) => {
        // The class itself needs no page of ours: leave straight for the meeting.
        if (result.url && !result.isHost) window.location.replace(result.url);
        setJoin(result);
      })
      .catch((err: unknown) => setError(err instanceof ApiError && err.status === 404 ? "We could not find this class." : userMessage(err, "Couldn't open this class.")));
  }, [sessionId]);

  useEffect(load, [load]);

  const waiting = !!join?.sessionId && !join.url && !canAddLink;
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(load, WAIT_MS);
    return () => clearInterval(timer);
  }, [waiting, load]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6 py-10 text-center">
      <Logo />
      {error ? (
        <>
          <p role="alert" className="max-w-md text-sm text-foreground">{error}</p>
          <div className="flex gap-2">
            <Button onClick={load}>Try again</Button>
            <Button variant="outline" onClick={() => navigate(home, { replace: true })}>Go back</Button>
          </div>
        </>
      ) : !join ? (
        <>
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Opening your class…</p>
        </>
      ) : !join.url ? (
        <>
          <h1 className="text-xl font-semibold text-foreground">This class has no link yet</h1>
          {canAddLink && join.sessionId ? (
            <AddLink sessionId={join.sessionId} onSaved={load} />
          ) : (
            <p className="max-w-md text-sm text-muted-foreground">
              Your teacher has not added the class link yet. Keep this page open and the class will open when it is ready.
            </p>
          )}
          <div className="flex gap-2">
            {!canAddLink && <Button onClick={load}>Check again</Button>}
            <Button variant="outline" onClick={() => navigate(home, { replace: true })}>Go back</Button>
          </div>
        </>
      ) : (
        <>
          <h1 className="text-xl font-semibold text-foreground">Your class link is ready</h1>
          <div className="flex flex-wrap justify-center gap-2">
            {join.url && zoomAppLink(join.url) && (
              <Button asChild size="lg">
                <a href={zoomAppLink(join.url)!}>
                  <MonitorPlay className="h-4 w-4" /> Open in Zoom app
                </a>
              </Button>
            )}
            <Button asChild size="lg" variant="outline">
              <a href={join.url ?? "#"} target="_blank" rel="noreferrer">
                <ExternalLink className="h-4 w-4" /> {join.url && zoomAppLink(join.url) ? "Open in browser" : "Open class"}
              </a>
            </Button>
          </div>
          {join.isHost ? (
            <EndClass sessionId={join.sessionId} onDone={() => navigate(home, { replace: true })} />
          ) : (
            <Button variant="outline" onClick={() => navigate(home, { replace: true })}>Go back</Button>
          )}
        </>
      )}
    </div>
  );
}

function AddLink({ sessionId, onSaved }: { sessionId: string; onSaved: () => void }) {
  const [link, setLink] = useState("");
  const [repeat, setRepeat] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await saveClassLink(sessionId, link.trim(), repeat);
      onSaved();
    } catch (err) {
      setError(userMessage(err, "Couldn't save the link."));
      setBusy(false);
    }
  }

  return (
    <form
      className="flex w-full max-w-md flex-col gap-3 rounded-xl border border-border bg-card p-5 text-left"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div className="grid gap-1.5">
        <Label htmlFor="add-class-link">Zoom, Google Meet or other link</Label>
        <Input id="add-class-link" required inputMode="url" maxLength={1000} placeholder="https://zoom.us/j/123456789" value={link} onChange={(e) => setLink(e.target.value)} />
      </div>
      <div className="flex items-start gap-2.5">
        <Checkbox id="add-class-link-repeat" className="mt-0.5" checked={repeat} onCheckedChange={(v) => setRepeat(v === true)} />
        <Label htmlFor="add-class-link-repeat" className="leading-snug">If this is a batch, use it for all its classes for 30 days</Label>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={busy || !link.trim()}>{busy ? "Saving…" : "Save link and open class"}</Button>
    </form>
  );
}

function EndClass({ sessionId, onDone }: { sessionId: string; onDone: () => void }) {
  const [needs, setNeeds] = useState<ApiCompletionRequirements | null>(null);
  const [status, setStatus] = useState<TeacherClassStatus>("CompletedFully");
  const [reason, setReason] = useState<TeacherReviewReason>("ShortDuration");
  const [note, setNote] = useState("");
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function open() {
    setError(null);
    getCompletionRequirements(sessionId)
      .then(setNeeds)
      .catch((err: unknown) => setError(userMessage(err)));
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await completeSession(
        sessionId,
        summary.trim() || undefined,
        needs?.requiresReview ? { reason, note: note.trim() } : undefined,
        { classStatus: status, adminNote: note },
      );
      onDone();
    } catch (err) {
      setError(userMessage(err, "Couldn't end the class."));
      setBusy(false);
    }
  }

  if (!needs) {
    return (
      <>
        <p className="max-w-md text-sm text-muted-foreground">Keep this page open, and end the class here when you finish.</p>
        <Button variant="outline" onClick={open}>End class</Button>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </>
    );
  }

  return (
    <form
      className="flex w-full max-w-md flex-col gap-3 rounded-xl border border-border bg-card p-5 text-left"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div className="grid gap-1.5">
        <Label htmlFor="class-status">How did the class go?</Label>
        <select id="class-status" className={SELECT} value={status} onChange={(e) => setStatus(e.target.value as TeacherClassStatus)}>
          {TEACHER_CLASS_STATUS_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </div>
      {needs.requiresReview && (
        <div className="grid gap-1.5">
          <Label htmlFor="class-reason">This class goes to admin review. Why?</Label>
          <select id="class-reason" className={SELECT} value={reason} onChange={(e) => setReason(e.target.value as TeacherReviewReason)}>
            {REASONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
          <p className="text-xs text-muted-foreground">{needs.reasons.join(" ")}</p>
        </div>
      )}
      <div className="grid gap-1.5">
        <Label htmlFor="class-note">Note for the admin team</Label>
        <Textarea
          id="class-note"
          placeholder="e.g. Child joined 10 minutes late"
          required={status !== "CompletedFully" || (needs.requiresReview && (reason === "ShortDuration" || reason === "Other"))}
          maxLength={1000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="class-summary">Class summary for parents (optional)</Label>
        <Textarea
          id="class-summary"
          placeholder="e.g. Practised vowel sounds and read one short story"
          maxLength={2000}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={busy}>{busy ? "Ending…" : "End class"}</Button>
    </form>
  );
}
