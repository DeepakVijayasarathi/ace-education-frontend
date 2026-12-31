/** Lesson plans per batch: teachers write them, admin and coordinators read them. */
import { useState, type FormEvent } from "react";
import { Loader2, NotebookPen, Pencil, Plus, Trash2, Users } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { InlineAlert } from "@/components/InlineAlert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useApiData } from "@/api/hooks";
import { deleteLessonPlan, getLessonOptions, listLessonPlans, saveLessonPlan, type LessonOptions, type LessonPlan } from "@/api/academics";
import { localToday } from "@/api/staffAttendance";
import { userMessage } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { BatchPicker, useBatches } from "./BatchPicker";
import { closeSafely } from "./unsaved";

const FIELDS = [
  { key: "objectives", label: "Objectives", max: 2000 },
  { key: "activities", label: "Activities", max: 4000 },
  { key: "materials", label: "Materials", max: 2000 },
  { key: "homework", label: "Homework", max: 2000 },
] as const;

export default function LessonPlans({ canEdit }: { canEdit: boolean }) {
  const { batches, batchId, setBatchId, loading, error } = useBatches();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Academics"
        title="Lesson Plans"
        description="What each class will cover."
        actions={<BatchPicker batches={batches} value={batchId} onChange={setBatchId} />}
      />
      {error && <InlineAlert variant="error">{error}</InlineAlert>}
      {batchId ? (
        <Plans key={batchId} batchId={batchId} canEdit={canEdit} />
      ) : loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        !error && <EmptyState icon={Users} title="No batches to show yet" description="Your batches will appear here once they are set up." />
      )}
    </div>
  );
}

function Plans({ batchId, canEdit }: { batchId: string; canEdit: boolean }) {
  const { toast } = useToast();
  const { data, loading, error, reload } = useApiData<LessonPlan[]>(() => listLessonPlans(batchId), []);
  const [editing, setEditing] = useState<LessonPlan | "new" | null>(null);

  async function remove(plan: LessonPlan) {
    if (!window.confirm(`Delete the plan "${plan.title}"?`)) return;
    try {
      await deleteLessonPlan(plan.id);
      reload();
    } catch (e) {
      toast({ title: userMessage(e), variant: "error" });
    }
  }

  return (
    <>
      {error && <InlineAlert variant="error">{error}</InlineAlert>}
      {canEdit && <Button className="self-start" size="sm" onClick={() => setEditing("new")}><Plus className="h-4 w-4" /> New plan</Button>}
      {!data.length && loading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {!data.length && !loading && !error && (
        <EmptyState
          icon={NotebookPen}
          title="No lesson plans for this batch yet"
          description={canEdit ? "Click “New plan” to write the first one." : "They appear here as soon as the teacher adds one."}
        />
      )}
      {data.map((plan) => (
        <Card key={plan.id}>
          <CardContent className="pt-6 text-sm">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="font-semibold">{plan.title}</h2>
                <p className="text-muted-foreground">
                  {formatDate(plan.lessonDate)} · {plan.teacherName}{plan.levelName ? ` · ${plan.levelName}` : ""}
                </p>
              </div>
              {canEdit && (
                <div className="flex shrink-0">
                  <Button variant="ghost" size="icon" aria-label={`Edit ${plan.title}`} onClick={() => setEditing(plan)}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" aria-label={`Delete ${plan.title}`} onClick={() => remove(plan)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              )}
            </div>
            {FIELDS.map((f) =>
              plan[f.key] ? <p key={f.key} className="mt-2 whitespace-pre-line"><span className="font-medium">{f.label}: </span>{plan[f.key]}</p> : null,
            )}
          </CardContent>
        </Card>
      ))}
      {editing && <PlanDialog batchId={batchId} plan={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={reload} />}
    </>
  );
}

const NONE = "none";

function PlanDialog({ batchId, plan, onClose, onSaved }: { batchId: string; plan: LessonPlan | null; onClose: () => void; onSaved: () => void }) {
  const options = useApiData<LessonOptions>(() => getLessonOptions(batchId), { sessions: [], levels: [] }, { sessions: [], levels: [] });
  const [saved] = useState({
    classSessionId: plan?.classSessionId ?? null,
    levelId: plan?.levelId ?? null,
    lessonDate: plan?.lessonDate ?? localToday(),
    title: plan?.title ?? "",
    objectives: plan?.objectives ?? "",
    activities: plan?.activities ?? "",
    materials: plan?.materials ?? "",
    homework: plan?.homework ?? "",
  });
  const [form, setForm] = useState(saved);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function pickSession(id: string) {
    const session = options.data.sessions.find((s) => s.id === id);
    // en-CA formats as yyyy-mm-dd in the viewer's own zone.
    const lessonDate = session ? new Date(session.startAtUtc).toLocaleDateString("en-CA") : form.lessonDate;
    setForm({ ...form, classSessionId: session ? id : null, lessonDate });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await saveLessonPlan({ ...form, batchId }, plan?.id);
      onSaved();
      onClose();
    } catch (err) {
      setError(userMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && closeSafely(JSON.stringify(form) !== JSON.stringify(saved), busy, onClose)}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{plan ? "Edit lesson plan" : "New lesson plan"}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-3">
          {options.error && <InlineAlert variant="error">{options.error}</InlineAlert>}
          {options.data.sessions.length > 0 && (
            <div className="grid gap-1.5">
              <Label htmlFor="lp-session">Class (optional)</Label>
              <Select value={form.classSessionId ?? NONE} onValueChange={pickSession}>
                <SelectTrigger id="lp-session"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Not tied to a class</SelectItem>
                  {options.data.sessions.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{new Date(s.startAtUtc).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {options.data.levels.length > 0 && (
            <div className="grid gap-1.5">
              <Label htmlFor="lp-level">Curriculum level (optional)</Label>
              <Select value={form.levelId ?? NONE} onValueChange={(v) => setForm({ ...form, levelId: v === NONE ? null : v })}>
                <SelectTrigger id="lp-level"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>No level</SelectItem>
                  {options.data.levels.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="grid gap-1.5"><Label htmlFor="lp-date">Date</Label><Input id="lp-date" type="date" required value={form.lessonDate} onChange={(e) => setForm({ ...form, lessonDate: e.target.value })} /></div>
          <div className="grid gap-1.5"><Label htmlFor="lp-title">Title</Label><Input id="lp-title" placeholder="e.g. Short vowel sounds" required maxLength={150} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          {FIELDS.map((f) => (
            <div key={f.key} className="grid gap-1.5">
              <Label htmlFor={`lp-${f.key}`}>{f.label}</Label>
              <Textarea id={`lp-${f.key}`} maxLength={f.max} value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
            </div>
          ))}
          {error && <InlineAlert variant="error">{error}</InlineAlert>}
          <Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Save plan</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
