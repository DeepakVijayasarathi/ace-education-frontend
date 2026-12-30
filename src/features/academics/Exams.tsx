/** Exams, marks and rank list per batch. A teacher sees only their own batches. */
import { useState, type FormEvent } from "react";
import { ClipboardList, Loader2, Pencil, Plus, Trash2, Trophy, Users } from "lucide-react";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useApiData } from "@/api/hooks";
import {
  deleteExam, getGradeBands, getMarks, getRankList, listExams, publishExam, saveExam, saveGradeBands, saveMarks,
  type Exam, type GradeBand, type MarkRow, type RankRow,
} from "@/api/academics";
import { userMessage } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { BatchPicker, useBatches } from "./BatchPicker";
import { ChildResults } from "./ChildResults";
import { closeSafely } from "./unsaved";

interface Props {
  /** False for read-only viewers such as coordinators. */
  canEdit: boolean;
  /** Admin screens may change the grading scale. */
  canEditGrades?: boolean;
}

export default function Exams({ canEdit, canEditGrades = false }: Props) {
  const { batches, batchId, setBatchId, loading, error } = useBatches();
  const [grading, setGrading] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Academics"
        title="Exams & Results"
        description="Schedule tests, enter marks and share report cards."
        actions={
          <>
            {canEditGrades && <Button variant="outline" onClick={() => setGrading(true)}>Grading scale</Button>}
            <BatchPicker batches={batches} value={batchId} onChange={setBatchId} />
          </>
        }
      />
      {error && <InlineAlert variant="error">{error}</InlineAlert>}
      {batchId ? (
        <BatchExams key={batchId} batchId={batchId} canEdit={canEdit} />
      ) : loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        !error && <EmptyState icon={Users} title="No batches to show yet" description="Your batches will appear here once they are set up." />
      )}
      {grading && <GradesDialog onClose={() => setGrading(false)} />}
    </div>
  );
}

function BatchExams({ batchId, canEdit }: { batchId: string; canEdit: boolean }) {
  const { toast } = useToast();
  const exams = useApiData<Exam[]>(() => listExams(batchId), []);
  const ranks = useApiData<RankRow[]>(() => getRankList(batchId), []);
  const [editing, setEditing] = useState<Exam | "new" | null>(null);
  const [marking, setMarking] = useState<Exam | null>(null);
  const [viewing, setViewing] = useState<RankRow | null>(null);

  const reload = () => {
    exams.reload();
    ranks.reload();
  };

  async function act(run: () => Promise<void>) {
    try {
      await run();
      reload();
    } catch (e) {
      toast({ title: userMessage(e), variant: "error" });
    }
  }

  if (exams.loading && !exams.data.length) return <Loader2 className="mx-auto h-6 w-6 animate-spin" aria-label="Loading" />;
  return (
    <>
      {exams.error && <InlineAlert variant="error">{exams.error}</InlineAlert>}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">Exams</h2>
            {canEdit && <Button size="sm" onClick={() => setEditing("new")}><Plus className="h-4 w-4" /> Schedule exam</Button>}
          </div>
          {!exams.data.length ? (
            !exams.error && (
              <EmptyState
                icon={ClipboardList}
                title="No exams scheduled for this batch"
                description={canEdit ? "Click “Schedule exam” to plan the first one." : "They appear here once the teacher schedules one."}
                className="mt-3 py-8"
              />
            )
          ) : (
            <ul className="mt-3 divide-y">
              {exams.data.map((exam) => (
                <li key={exam.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium">{exam.title}</p>
                    <p className="text-muted-foreground">
                      {formatDate(exam.scheduledOn)}{exam.startTime ? ` at ${exam.startTime.slice(0, 5)}` : ""} · {exam.maxMarks} marks · {exam.markedCount} entered
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="secondary">{exam.published ? "Shared with parents" : "Not shared"}</Badge>
                    <Button size="sm" variant="outline" onClick={() => setMarking(exam)}>{canEdit ? "Enter marks" : "View marks"}</Button>
                    {canEdit && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => act(() => publishExam(exam.id, !exam.published))}>
                          {exam.published ? "Hide results" : "Share results"}
                        </Button>
                        <Button variant="ghost" size="icon" aria-label={`Edit ${exam.title}`} onClick={() => setEditing(exam)}><Pencil className="h-4 w-4" /></Button>
                        <Button
                          variant="ghost" size="icon" aria-label={`Delete ${exam.title}`}
                          onClick={() => window.confirm(`Delete ${exam.title} and its marks?`) && act(() => deleteExam(exam.id))}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardContent className="pt-6">
          <h2 className="font-semibold">Rank list</h2>
          <p className="text-sm text-muted-foreground">Staff only. Based on shared results.</p>
          {ranks.error && <InlineAlert variant="error">{ranks.error}</InlineAlert>}
          {!ranks.data.length ? (
            !ranks.error && !ranks.loading && (
              <EmptyState icon={Trophy} title="No ranks yet" description="Share an exam's results to see ranks." className="mt-3 py-8" />
            )
          ) : (
            <Table>
              <TableHeader>
                <TableRow><TableHead>Rank</TableHead><TableHead>Student</TableHead><TableHead>Score</TableHead><TableHead>Grade</TableHead><TableHead /></TableRow>
              </TableHeader>
              <TableBody>
                {ranks.data.map((r) => (
                  <TableRow key={r.childId}>
                    <TableCell>{r.rank}</TableCell>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell>{r.total}/{r.maxTotal} ({r.percent}%)</TableCell>
                    <TableCell>{r.grade}</TableCell>
                    <TableCell><Button size="sm" variant="ghost" onClick={() => setViewing(r)}>Report card</Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      {editing && <ExamDialog batchId={batchId} exam={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={reload} />}
      {marking && <MarksDialog exam={marking} canEdit={canEdit} onClose={() => setMarking(null)} onSaved={reload} />}
      {viewing && (
        <Dialog open onOpenChange={(open) => !open && setViewing(null)}>
          <DialogContent className="max-h-[85vh] overflow-y-auto">
            <DialogHeader><DialogTitle>{viewing.name}</DialogTitle></DialogHeader>
            <ChildResults childId={viewing.childId} />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}

function ExamDialog({ batchId, exam, onClose, onSaved }: { batchId: string; exam: Exam | null; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    title: exam?.title ?? "",
    scheduledOn: exam?.scheduledOn ?? "",
    startTime: exam?.startTime?.slice(0, 5) ?? "",
    maxMarks: String(exam?.maxMarks ?? 100),
    syllabus: exam?.syllabus ?? "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await saveExam(
        { ...form, batchId, maxMarks: Number(form.maxMarks), startTime: form.startTime ? `${form.startTime}:00` : null },
        exam?.id,
      );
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
        <DialogHeader><DialogTitle>{exam ? "Edit exam" : "Schedule exam"}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="grid gap-1.5"><Label htmlFor="ex-title">Title</Label><Input id="ex-title" placeholder="e.g. Unit test 1" required maxLength={150} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="grid gap-1.5"><Label htmlFor="ex-date">Date</Label><Input id="ex-date" type="date" required value={form.scheduledOn} onChange={(e) => setForm({ ...form, scheduledOn: e.target.value })} /></div>
            <div className="grid gap-1.5"><Label htmlFor="ex-time">Time (optional)</Label><Input id="ex-time" type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></div>
            <div className="grid gap-1.5"><Label htmlFor="ex-max">Maximum marks</Label><Input id="ex-max" type="number" min={1} max={1000} required value={form.maxMarks} onChange={(e) => setForm({ ...form, maxMarks: e.target.value })} /></div>
          </div>
          <div className="grid gap-1.5"><Label htmlFor="ex-syllabus">What it covers</Label><Textarea id="ex-syllabus" maxLength={2000} value={form.syllabus} onChange={(e) => setForm({ ...form, syllabus: e.target.value })} /></div>
          {error && <InlineAlert variant="error">{error}</InlineAlert>}
          <Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Save exam</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type Draft = { childId: string; name: string; marks: string; absent: boolean; remarks: string };

function MarksDialog({ exam, canEdit, onClose, onSaved }: { exam: Exam; canEdit: boolean; onClose: () => void; onSaved: () => void }) {
  const rows = useApiData<MarkRow[]>(() => getMarks(exam.id), []);
  const [edits, setEdits] = useState<Record<string, Draft>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const drafts = rows.data.map(
    (r) => edits[r.childId] ?? { childId: r.childId, name: r.name, marks: r.marks?.toString() ?? "", absent: r.absent, remarks: r.remarks ?? "" },
  );
  const change = (draft: Draft) => setEdits((all) => ({ ...all, [draft.childId]: draft }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await saveMarks(
        exam.id,
        drafts.map((d) => ({ childId: d.childId, marks: d.absent || d.marks === "" ? null : Number(d.marks), absent: d.absent, remarks: d.remarks })),
      );
      onSaved();
      onClose();
    } catch (err) {
      setError(userMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && closeSafely(Object.keys(edits).length > 0, busy, onClose)}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>{exam.title} · out of {exam.maxMarks}</DialogTitle></DialogHeader>
        {rows.error && <InlineAlert variant="error">{rows.error}</InlineAlert>}
        {!drafts.length ? (
          rows.loading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : (
            !rows.error && <EmptyState icon={Users} title="No students in this batch" description="Add students to the batch to enter their marks." className="py-8" />
          )
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-3">
            {drafts.map((d) => (
              <div key={d.childId} className="grid gap-2 border-b pb-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">{d.name}</span>
                  <div className="flex items-center gap-3">
                    <Input
                      className="w-24" type="number" min={0} max={exam.maxMarks} step="0.01" aria-label={`Marks for ${d.name}`}
                      disabled={!canEdit || d.absent} value={d.absent ? "" : d.marks} onChange={(e) => change({ ...d, marks: e.target.value })}
                    />
                    <label className="flex items-center gap-1.5">
                      <input type="checkbox" disabled={!canEdit} checked={d.absent} onChange={(e) => change({ ...d, absent: e.target.checked })} /> Absent
                    </label>
                  </div>
                </div>
                <Input
                  placeholder="Remarks (optional)" maxLength={500} aria-label={`Remarks for ${d.name}`}
                  disabled={!canEdit} value={d.remarks} onChange={(e) => change({ ...d, remarks: e.target.value })}
                />
              </div>
            ))}
            {error && <InlineAlert variant="error">{error}</InlineAlert>}
            {canEdit && <Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Save marks</Button>}
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function GradesDialog({ onClose }: { onClose: () => void }) {
  const saved = useApiData<GradeBand[]>(getGradeBands, []);
  const [edited, setEdited] = useState<GradeBand[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const bands = edited ?? saved.data;
  const change = (index: number, patch: Partial<GradeBand>) => setEdited(bands.map((b, i) => (i === index ? { ...b, ...patch } : b)));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await saveGradeBands(bands);
      onClose();
    } catch (err) {
      setError(userMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Grading scale</DialogTitle></DialogHeader>
        {saved.error && <InlineAlert variant="error">{saved.error}</InlineAlert>}
        <form onSubmit={submit} className="flex flex-col gap-2">
          {bands.map((band, i) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              <Input className="w-24" required maxLength={10} aria-label={`Grade ${i + 1} name`} value={band.grade} onChange={(e) => change(i, { grade: e.target.value })} />
              <span>from</span>
              <Input className="w-24" type="number" min={0} max={100} required aria-label={`Grade ${i + 1} minimum percent`} value={band.minPercent} onChange={(e) => change(i, { minPercent: Number(e.target.value) })} />
              <span>%</span>
              <Button type="button" variant="ghost" size="icon" aria-label={`Remove grade ${i + 1}`} onClick={() => setEdited(bands.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => setEdited([...bands, { grade: "", minPercent: 0 }])}><Plus className="h-4 w-4" /> Add grade</Button>
          {error && <InlineAlert variant="error">{error}</InlineAlert>}
          <Button type="submit" disabled={busy || saved.loading}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Save scale</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
