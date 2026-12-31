/** Levels of a course and where each student stands. Teachers see their own students and cannot edit levels. */
import { useState, type FormEvent } from "react";
import { BookOpen, Layers, Loader2, Pencil, Plus, Trash2, Users } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { InlineAlert } from "@/components/InlineAlert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast, useToast } from "@/hooks/use-toast";
import { useApiData } from "@/api/hooks";
import { deleteLevel, getCourseCurriculum, listCurriculumCourses, recordAssessment, saveLevel, type Level, type StudentProgress } from "@/api/curriculum";
import { userMessage } from "@/lib/api";
import { utcIsoToLocalDateTime } from "@/lib/datetime";
import { formatDate } from "@/lib/utils";

export default function Curriculum({ canEditLevels }: { canEditLevels: boolean }) {
  const courses = useApiData<{ id: string; name: string }[]>(listCurriculumCourses, []);
  const [picked, setPicked] = useState("");
  const courseId = picked || courses.data[0]?.id || "";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Academics"
        title={canEditLevels ? "Curriculum" : "Progress Levels"}
        description="Levels, books and assessments, and where each student stands."
        actions={
          courses.data.length > 0 && (
            <Select value={courseId} onValueChange={setPicked}>
              <SelectTrigger className="w-64" aria-label="Course">
                <SelectValue placeholder="Choose a course" />
              </SelectTrigger>
              <SelectContent>
                {courses.data.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )
        }
      />
      {courses.error && <InlineAlert variant="error">{courses.error}</InlineAlert>}
      {courseId ? (
        <Course key={courseId} courseId={courseId} canEditLevels={canEditLevels} />
      ) : courses.loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        !courses.error && <EmptyState icon={BookOpen} title="No courses to show yet" description="Courses will appear here once they are set up." />
      )}
    </div>
  );
}

function Course({ courseId, canEditLevels }: { courseId: string; canEditLevels: boolean }) {
  const { toast } = useToast();
  const { data, loading, error, reload } = useApiData(() => getCourseCurriculum(courseId), { levels: [], students: [] });
  const [editing, setEditing] = useState<Level | "new" | null>(null);
  const [assessing, setAssessing] = useState<StudentProgress | null>(null);

  async function remove(level: Level) {
    if (!window.confirm(`Remove ${level.name}?`)) return;
    try {
      await deleteLevel(level.id);
      reload();
    } catch (e) {
      toast({ title: userMessage(e), variant: "error" });
    }
  }

  if (loading && !data.levels.length) return <Loader2 className="mx-auto h-6 w-6 animate-spin" aria-label="Loading" />;
  return (
    <>
      {error && <InlineAlert variant="error">{error}</InlineAlert>}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">Levels</h2>
            {canEditLevels && (
              <Button size="sm" onClick={() => setEditing("new")}>
                <Plus className="h-4 w-4" /> Add level
              </Button>
            )}
          </div>
          {!data.levels.length ? (
            !error && (
              <EmptyState
                icon={Layers}
                title="No levels set for this course yet"
                description={canEditLevels ? "Click “Add level” to build the first step." : "They appear here once the academy adds them."}
                className="mt-3 py-8"
              />
            )
          ) : (
            <ol className="mt-3 divide-y">
              {data.levels.map((level) => (
                <li key={level.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0 text-sm">
                    <p className="font-medium">{level.sortOrder}. {level.name}</p>
                    {level.books && <p className="whitespace-pre-line text-muted-foreground">Books: {level.books}</p>}
                    {level.goals && <p className="whitespace-pre-line text-muted-foreground">Goals: {level.goals}</p>}
                  </div>
                  {canEditLevels && (
                    <div className="flex shrink-0">
                      <Button variant="ghost" size="icon" aria-label={`Edit ${level.name}`} onClick={() => setEditing(level)}><Pencil className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" aria-label={`Remove ${level.name}`} onClick={() => remove(level)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <h2 className="font-semibold">Students</h2>
          {!data.students.length ? (
            !error && (
              <EmptyState icon={Users} title="No students on this course yet" description="Students appear here once they join a batch." className="mt-3 py-8" />
            )
          ) : (
            <ul className="mt-3 divide-y">
              {data.students.map((s) => (
                <li key={s.childId} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <span className="font-medium">{s.childName}</span>
                  <Badge variant="secondary">
                    {!s.levels.length ? "No levels yet" : (s.levels.find((l) => l.id === s.currentLevelId)?.name ?? "All levels passed")}
                  </Badge>
                  <span className="text-muted-foreground">
                    {s.assessments[0] ? `${s.assessments[0].levelName}: ${s.assessments[0].score}/100 on ${formatDate(s.assessments[0].takenOn)}` : "Not assessed"}
                  </span>
                  <Button size="sm" variant="outline" disabled={!s.levels.length} onClick={() => setAssessing(s)}>Record assessment</Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      {editing && (
        <LevelDialog
          courseId={courseId}
          level={editing === "new" ? null : editing}
          nextOrder={Math.max(0, ...data.levels.map((l) => l.sortOrder)) + 1}
          onClose={() => setEditing(null)}
          onSaved={reload}
        />
      )}
      {assessing && <AssessDialog student={assessing} onClose={() => setAssessing(null)} onSaved={reload} />}
    </>
  );
}

function LevelDialog({ courseId, level, nextOrder, onClose, onSaved }: { courseId: string; level: Level | null; nextOrder: number; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ name: level?.name ?? "", sortOrder: level?.sortOrder ?? nextOrder, books: level?.books ?? "", goals: level?.goals ?? "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await saveLevel(courseId, form, level?.id);
      toast({ variant: "success", title: "Level saved" });
      onSaved();
      onClose();
    } catch (err) {
      setError(userMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{level ? "Edit level" : "Add level"}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="grid gap-1.5"><Label htmlFor="lv-name">Name</Label><Input placeholder="e.g. Level 1" id="lv-name" required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="grid gap-1.5"><Label htmlFor="lv-order">Order</Label><Input placeholder="e.g. 1" id="lv-order" type="number" min={1} max={100} required value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) })} /></div>
          <div className="grid gap-1.5"><Label htmlFor="lv-books">Books and materials</Label><Textarea placeholder="e.g. Jolly Phonics 1" id="lv-books" maxLength={2000} value={form.books} onChange={(e) => setForm({ ...form, books: e.target.value })} /></div>
          <div className="grid gap-1.5"><Label htmlFor="lv-goals">Goals to move up</Label><Textarea placeholder="What a child can do after this level" id="lv-goals" maxLength={2000} value={form.goals} onChange={(e) => setForm({ ...form, goals: e.target.value })} /></div>
          {error && <InlineAlert variant="error">{error}</InlineAlert>}
          <Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Save level</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AssessDialog({ student, onClose, onSaved }: { student: StudentProgress; onClose: () => void; onSaved: () => void }) {
  const [levelId, setLevelId] = useState(student.currentLevelId ?? student.levels[student.levels.length - 1].id);
  const [takenOn, setTakenOn] = useState(utcIsoToLocalDateTime(new Date().toISOString()).date);
  const [score, setScore] = useState("");
  const [passed, setPassed] = useState(true);
  const [remarks, setRemarks] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await recordAssessment({ childId: student.childId, levelId, takenOn, score: Number(score), passed, remarks });
      toast({ variant: "success", title: "Assessment saved" });
      onSaved();
      onClose();
    } catch (err) {
      setError(userMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Assess {student.childName}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="as-level">Level</Label>
            <Select value={levelId} onValueChange={setLevelId}>
              <SelectTrigger id="as-level"><SelectValue /></SelectTrigger>
              <SelectContent>{student.levels.map((l) => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5"><Label htmlFor="as-date">Date</Label><Input id="as-date" type="date" required value={takenOn} onChange={(e) => setTakenOn(e.target.value)} /></div>
          <div className="grid gap-1.5"><Label htmlFor="as-score">Score out of 100</Label><Input placeholder="e.g. 80" id="as-score" type="number" min={0} max={100} required value={score} onChange={(e) => setScore(e.target.value)} /></div>
          <label className="flex min-h-9 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 shrink-0" checked={passed} onChange={(e) => setPassed(e.target.checked)} /> Passed — ready for the next level</label>
          <div className="grid gap-1.5"><Label htmlFor="as-remarks">Remarks</Label><Textarea placeholder="Strengths and what to practise next" id="as-remarks" maxLength={1000} value={remarks} onChange={(e) => setRemarks(e.target.value)} /></div>
          {error && <InlineAlert variant="error">{error}</InlineAlert>}
          <Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Save result</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
