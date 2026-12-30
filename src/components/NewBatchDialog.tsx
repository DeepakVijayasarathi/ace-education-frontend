import { useMemo, useState } from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BatchPaymentPlanFields, DEFAULT_PAYMENT_PLAN, isPaymentPlanValid, type BatchPaymentPlanState } from "@/components/BatchPaymentPlanFields";
import { TeacherPayFields } from "@/components/TeacherPayFields";
import { TimeZoneField } from "@/components/TimeZoneField";
import { createBatch, generateSchedule, type TeacherOption, type TeacherPayBasis } from "@/api/batches";
import { saveClassLink } from "@/api/classLinks";
import type { ApiCourseOption } from "@/api/courses";
import { apiEnabled, userMessage } from "@/lib/api";
import { slotToApi } from "@/lib/batchTime";
import { BATCH_OWNERS, DAY_SETS, USUAL_INSTALMENT_AFTER, suggestBatchName } from "@/lib/batchSetup";

interface Props {
  onClose: () => void;
  courses: ApiCourseOption[];
  coursesLoading: boolean;
  coursesError: string | null;
  onRetryCourses: () => void;
  teachers: Pick<TeacherOption, "teacherProfileId" | "fullName" | "departmentName">[];
  /** Called once the batch exists, with what to tell the user. `warning` when its classes could not be made. */
  onCreated: (message: string, warning?: boolean) => void;
}

const Star = () => <span className="text-destructive">*</span>;

/**
 * One form for a batch and its timetable: course, whose batch, days, time slot, teacher, number of
 * sessions. Mounted only while open, so every batch starts from a blank form.
 */
export function NewBatchDialog({ onClose, courses, coursesLoading, coursesError, onRetryCourses, teachers, onCreated }: Props) {
  const [courseId, setCourseId] = useState("");
  const [owner, setOwner] = useState("");
  const [daySet, setDaySet] = useState("");
  const [time, setTime] = useState("");
  const [teacher, setTeacher] = useState("");
  const [sessions, setSessions] = useState("");
  const [start, setStart] = useState("");
  // Until it is typed in, the name follows the choices above it.
  const [typedName, setTypedName] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const [capacity, setCapacity] = useState("8");
  const [moreOpen, setMoreOpen] = useState(false);
  const [pay, setPay] = useState("");
  const [payBasis, setPayBasis] = useState<TeacherPayBasis>("PerClass");
  const [zone, setZone] = useState("");
  const [plan, setPlan] = useState<BatchPaymentPlanState>(DEFAULT_PAYMENT_PLAN);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const course = courses.find((c) => c.id === courseId);
  const personal = course?.type === "Individual";
  const name = typedName ?? suggestBatchName(course?.name ?? "", daySet, time, owner);
  const sessionCount = Number(sessions);

  function chooseCourse(id: string) {
    setCourseId(id);
    const next = courses.find((c) => c.id === id);
    const total = next?.totalSessions;
    setSessions(total ? String(total) : "");
    setPlan(
      total && total > USUAL_INSTALMENT_AFTER
        ? { paymentPlanType: "AfterSessions", paymentAfterSessionsCount: String(USUAL_INSTALMENT_AFTER), paymentDueDate: "" }
        : DEFAULT_PAYMENT_PLAN
    );
  }

  const missing = useMemo(() => {
    const list: string[] = [];
    if (!courseId) list.push("course");
    if (!owner) list.push("whose batch");
    if (!daySet) list.push("days");
    if (!time) list.push("time slot");
    if (!teacher) list.push("teacher");
    if (!Number.isInteger(sessionCount) || sessionCount < 1 || sessionCount > 500) list.push("number of sessions");
    if (!start) list.push("start date");
    if (!name.trim()) list.push("batch name");
    return list;
  }, [courseId, owner, daySet, time, teacher, sessionCount, start, name]);

  async function create() {
    if (missing.length > 0) {
      setError(`Please fill in: ${missing.join(", ")}.`);
      return;
    }
    if (!isPaymentPlanValid(plan)) {
      setMoreOpen(true);
      setError("Finish the payment plan under More options.");
      return;
    }
    const title = name.trim();
    if (!apiEnabled()) {
      onCreated(`"${title}" created. (Demo only — not persisted.)`);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const batch = await createBatch({
        courseId,
        teacherProfileId: teacher,
        name: title,
        capacity: personal ? 1 : Math.max(1, Number(capacity) || 1),
        startDate: start,
        ownerName: owner,
        paymentPlanType: plan.paymentPlanType,
        paymentAfterSessionsCount: plan.paymentPlanType === "AfterSessions" ? Number(plan.paymentAfterSessionsCount) : null,
        paymentDueDate: plan.paymentPlanType === "DueOnDate" ? plan.paymentDueDate : null,
        teacherPayoutPerClass: pay.trim() ? Number(pay) : null,
        teacherPayoutBasis: payBasis,
        timeZoneId: zone || null,
      });
      try {
        const days = DAY_SETS.find((d) => d.id === daySet)!.days;
        const made = await generateSchedule(batch.id, { startDate: start, slots: days.map((d) => slotToApi(d, time, zone || null)), sessionCount });
        let linked = "";
        if (link.trim() && made.length > 0) {
          try {
            linked = ` The class link is on the first ${(await saveClassLink(made[0].id, link.trim(), true)).classCount}.`;
          } catch (err) {
            onCreated(`Batch "${title}" was created with ${made.length} classes, but the class link was not saved: ${userMessage(err, "please try again.")} Add it from Sessions.`, true);
            return;
          }
        }
        onCreated(`Batch "${title}" created with ${made.length} classes.${linked}`);
      } catch (err) {
        // The batch is saved; closing the form stops a second try from making it twice.
        onCreated(`Batch "${title}" was created, but its classes were not: ${userMessage(err, "the timetable could not be made.")} Open Manage on the batch to add them.`, true);
      }
    } catch (err) {
      setError(userMessage(err, "Could not create the batch."));
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Create a batch</DialogTitle>
          <DialogDescription>This makes the batch and all its classes. Holidays are skipped.</DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void create();
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor="nb-course">Course <Star /></Label>
            <Select value={courseId} onValueChange={chooseCourse}>
              <SelectTrigger id="nb-course"><SelectValue placeholder="Select course" /></SelectTrigger>
              <SelectContent>
                {courses.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}{c.type === "Individual" ? " (1:1)" : ""}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {courses.length === 0 && (
              <p className="text-xs text-destructive">
                {coursesLoading ? "Loading courses…" : coursesError ? "Couldn't load the course list." : "No active courses yet. Add one under Courses first."}{" "}
                {!coursesLoading && <button type="button" className="font-semibold underline" onClick={onRetryCourses}>Retry</button>}
              </p>
            )}
          </div>

          <fieldset className="grid gap-1.5">
            <legend className="mb-1.5 text-sm font-medium">Whose batch? <Star /></legend>
            <div className="grid grid-cols-2 gap-2">
              {BATCH_OWNERS.map((o) => (
                <Button key={o} type="button" variant="pill" aria-pressed={owner === o} onClick={() => setOwner(o)}>{o}</Button>
              ))}
            </div>
          </fieldset>

          <fieldset className="grid gap-1.5">
            <legend className="mb-1.5 text-sm font-medium">Days <Star /></legend>
            <div className="grid grid-cols-2 gap-2">
              {DAY_SETS.map((d) => (
                <Button key={d.id} type="button" variant="pill" aria-pressed={daySet === d.id} aria-label={d.label} onClick={() => setDaySet(d.id)}>{d.short}</Button>
              ))}
            </div>
          </fieldset>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="nb-time">Time slot <Star /></Label>
              <Input id="nb-time" type="time" step={300} value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="nb-start">Start date <Star /></Label>
              <Input id="nb-start" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="nb-teacher">Teacher <Star /></Label>
              <Select value={teacher} onValueChange={setTeacher}>
                <SelectTrigger id="nb-teacher"><SelectValue placeholder="Select teacher" /></SelectTrigger>
                <SelectContent>
                  {teachers.map((t) => (
                    <SelectItem key={t.teacherProfileId} value={t.teacherProfileId}>{t.fullName}{t.departmentName ? ` · ${t.departmentName}` : ""}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {teachers.length === 0 && <p className="text-xs text-muted-foreground">No teachers yet. Add one under Users first.</p>}
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="nb-sessions">Number of sessions <Star /></Label>
              <Input id="nb-sessions" type="number" min={1} max={500} placeholder="e.g. 54" value={sessions} onChange={(e) => setSessions(e.target.value)} />
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="nb-name">Batch name <Star /></Label>
            <Input id="nb-name" maxLength={150} placeholder="Filled in from your choices" value={name} onChange={(e) => setTypedName(e.target.value)} />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="nb-link">Class link (optional)</Label>
            <Input id="nb-link" inputMode="url" maxLength={1000} placeholder="https://zoom.us/j/123456789" value={link} onChange={(e) => setLink(e.target.value)} />
            <p className="text-xs text-muted-foreground">Used for every class in the first 30 days. The teacher can add or change it later.</p>
          </div>

          <button
            type="button"
            className="flex items-center gap-1.5 self-start text-sm font-semibold text-primary"
            aria-expanded={moreOpen}
            onClick={() => setMoreOpen((v) => !v)}
          >
            More options <ChevronDown className={`h-4 w-4 transition-transform ${moreOpen ? "rotate-180" : ""}`} />
          </button>
          <p className="-mt-3 text-xs text-muted-foreground">
            {personal ? "1 seat" : `${capacity || "?"} seats`}
            {plan.paymentPlanType === "AfterSessions" && plan.paymentAfterSessionsCount
              ? `, next instalment after ${plan.paymentAfterSessionsCount} classes`
              : plan.paymentPlanType === "DueOnDate" ? ", payment due on a date" : ", fee already paid in full"}
          </p>
          {moreOpen && (
            <div className="flex flex-col gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="nb-capacity">Seats</Label>
                <Input id="nb-capacity" type="number" min={1} max={500} value={personal ? "1" : capacity} disabled={personal} onChange={(e) => setCapacity(e.target.value)} />
                {personal && <p className="text-xs text-muted-foreground">A 1:1 course always has one seat.</p>}
              </div>
              <TeacherPayFields id="nb-payout-per-class" basis={payBasis} onBasis={setPayBasis} amount={pay} onAmount={setPay} />
              <TimeZoneField id="nb-time-zone" value={zone} onChange={setZone} />
              <BatchPaymentPlanFields idPrefix="new-batch" value={plan} onChange={setPlan} />
            </div>
          )}

          {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {busy ? "Creating…" : "Create batch"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
