import { useState } from "react";
import { ClipboardCheck, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { useApiData } from "@/api/hooks";
import { getFeedbackPending, submitTeacherFeedback, type ApiFeedbackPendingSession } from "@/api/sessions";
import { apiEnabled, userMessage } from "@/lib/api";
import { TEACHER_CLASS_STATUS_OPTIONS, isTeacherFeedbackComplete, type TeacherClassStatus } from "@/lib/teacherClassStatus";
import { formatDate, formatTimeLabel } from "@/lib/utils";
import { utcIsoToLocalDateTime } from "@/lib/datetime";

/**
 * Client request 26 Oct 2026: every class needs the teacher's status (+ a note for the admin team
 * when it wasn't completed fully). The End Class form asks for it; a class that ended any other way
 * (tab closed, auto-completed) shows up here until she gives it. Hidden when nothing is pending.
 */
export function FeedbackPendingCard() {
  const { data: pending, reload } = useApiData<ApiFeedbackPendingSession[]>(
    () => (apiEnabled() ? getFeedbackPending() : Promise.resolve([])),
    [],
  );
  const [target, setTarget] = useState<ApiFeedbackPendingSession | null>(null);
  const [status, setStatus] = useState<TeacherClassStatus | "">("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (pending.length === 0) return null;

  function open(session: ApiFeedbackPendingSession) {
    setTarget(session);
    setStatus("");
    setNote("");
    setError(null);
  }

  async function save() {
    if (!target || !status) return;
    setSaving(true);
    setError(null);
    try {
      await submitTeacherFeedback(target.sessionId, status, note);
      setTarget(null);
      reload();
      toast({ variant: "success", title: "Feedback saved" });
    } catch (err) {
      setError(userMessage(err, "Could not save the feedback. Please try again."));
    } finally {
      setSaving(false);
    }
  }

  const when = (s: ApiFeedbackPendingSession) => {
    const { date, time } = utcIsoToLocalDateTime(s.scheduledStartAtUtc);
    return `${formatDate(date)} · ${formatTimeLabel(time)}`;
  };

  return (
    <Card className="border-amber-500/40">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ClipboardCheck className="h-5 w-5 text-amber-600" /> Feedback pending ({pending.length})
        </CardTitle>
        <CardDescription>These classes ended without your class status. Please add it — it's needed for your payout review.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {pending.map((s) => (
            <li key={s.sessionId} className="flex items-center justify-between gap-3 py-2.5">
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{s.className}</span>
                <span className="block text-xs text-muted-foreground">{when(s)}</span>
              </span>
              <Button size="sm" onClick={() => open(s)}>
                Add feedback
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>

      <Dialog open={!!target} onOpenChange={(o) => !o && !saving && setTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>How did the class go?</DialogTitle>
            <DialogDescription>{target ? `${target.className} · ${when(target)}` : ""} — for the admin team only, not sent to parents.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pending-class-status">Class status</Label>
            <select
              id="pending-class-status"
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              value={status}
              onChange={(e) => setStatus(e.target.value as TeacherClassStatus | "")}
            >
              <option value="">Select class status…</option>
              {TEACHER_CLASS_STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            {status && status !== "CompletedFully" && (
              <>
                <Label htmlFor="pending-admin-note" className="mt-2">Note for the admin team</Label>
                <Textarea id="pending-admin-note" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Network dropped at 5:50; parent informed" />
              </>
            )}
            {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTarget(null)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={save} disabled={saving || !isTeacherFeedbackComplete(status, note)}>
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
