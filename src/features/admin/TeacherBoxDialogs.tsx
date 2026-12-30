import { useEffect, useMemo, useState } from "react";
import { addDays, format, startOfWeek } from "date-fns";
import { ChevronLeft, ChevronRight, Copy, Download, IdCard, Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ErrorState } from "@/components/ErrorState";
import { WhatsAppLink } from "@/components/WhatsAppLink";
import { WorkingHoursEditor } from "@/components/WorkingHoursEditor";
import { useApiData } from "@/api/hooks";
import {
  deleteTeacherDetail,
  downloadAadhaarCard,
  getTeacherFormToken,
  getTeacherPersonal,
  listTeacherSessions,
  newTeacherFormToken,
  updateTeacherDetail,
  type TeacherPersonalDetail,
  type WorkingHour,
} from "@/api/teacherDetails";
import type { ApiClassSession } from "@/api/sessions";
import { useToast } from "@/hooks/use-toast";
import { apiEnabled, userMessage } from "@/lib/api";
import { clockLabel } from "@/lib/batchSetup";
import { weekSlots, workingHoursProblem, type SlotState } from "@/lib/teacherSlots";
import { cn, formatDate } from "@/lib/utils";

export interface TeacherBox {
  key: string;
  name: string;
  department: string;
  color: string;
  /** Null for a teacher who sent the form but has no login yet. */
  teacherProfileId: string | null;
  /** Null until the teacher sends the form. */
  detailId: string | null;
  workingHours: WorkingHour[];
}

const STYLE: Record<SlotState, string> = {
  full: "bg-destructive/15 text-destructive",
  free: "bg-success/15 text-success",
  leave: "bg-status-leave/15 text-[#af1261]",
  holiday: "bg-status-holiday/20 text-foreground/70",
  off: "bg-muted/40 text-muted-foreground/60",
};
const LABEL: Record<SlotState, string> = { full: "Full", free: "Available", leave: "On leave", holiday: "Holiday", off: "–" };
const BUSY = new Set<ApiClassSession["status"]>(["Scheduled", "InProgress", "Completed", "CarriedForward"]);

export function TeacherCalendarDialog({ box, now, isLeave, isHoliday, onPersonal, onClose }: {
  box: TeacherBox;
  now: Date;
  isLeave: (date: string) => boolean;
  isHoliday: (date: string) => boolean;
  onPersonal?: () => void;
  onClose: () => void;
}) {
  const [week, setWeek] = useState(() => startOfWeek(now, { weekStartsOn: 1 }));
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(week, i)), [week]);
  const [sessions, setSessions] = useState<ApiClassSession[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    setSessions(null);
    setError(null);
    if (!apiEnabled() || !box.teacherProfileId) {
      setSessions([]);
      return;
    }
    // A day either side: the week is in India time, wherever this screen is opened.
    listTeacherSessions(box.teacherProfileId, addDays(week, -1).toISOString(), addDays(week, 8).toISOString()).then(
      (items) => live && setSessions(items.filter((s) => BUSY.has(s.status))),
      (err) => live && setError(userMessage(err, "Could not load the classes."))
    );
    return () => {
      live = false;
    };
  }, [box.teacherProfileId, week, attempt]);

  const dates = days.map((d) => format(d, "yyyy-MM-dd"));
  const rows = sessions
    ? weekSlots(dates, box.workingHours, sessions.map((s) => ({ startUtc: s.scheduledStartAtUtc, endUtc: s.scheduledEndAtUtc, name: s.batchName ?? "Demo class" })), { isLeave, isHoliday })
    : [];
  const today = format(now, "yyyy-MM-dd");

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{box.name}&apos;s calendar</DialogTitle>
          <DialogDescription>Which slots are full and which are available, in India time.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <Button size="icon" variant="outline" className="h-9 w-9" aria-label="Previous week" onClick={() => setWeek((w) => addDays(w, -7))}><ChevronLeft className="h-4 w-4" /></Button>
            <span className="min-w-[11rem] text-center text-sm font-semibold text-foreground">{format(days[0], "d MMM")} – {format(days[6], "d MMM yyyy")}</span>
            <Button size="icon" variant="outline" className="h-9 w-9" aria-label="Next week" onClick={() => setWeek((w) => addDays(w, 7))}><ChevronRight className="h-4 w-4" /></Button>
          </div>
          {onPersonal && <Button variant="outline" size="sm" onClick={onPersonal}><IdCard className="h-4 w-4" /> Personal details</Button>}
        </div>
        {box.workingHours.length === 0 && (
          <p className="rounded-lg bg-warning/15 px-3 py-2 text-sm text-warning-foreground">
            {box.name} has not sent working hours yet, so only booked classes show here. Send the teacher form to get them.
          </p>
        )}
        {error ? (
          <ErrorState title="Couldn't load the calendar" description={error} onRetry={() => setAttempt((n) => n + 1)} />
        ) : !sessions ? (
          <Loader2 className="mx-auto my-10 h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" />
        ) : rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No classes this week.</p>
        ) : (
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Week calendar">
            <table className="w-full min-w-[680px] table-fixed border-separate border-spacing-1 text-xs">
              <thead>
                <tr>
                  <th className="w-[4.5rem] text-left font-medium text-muted-foreground">Time</th>
                  {days.map((d, i) => (
                    <th key={dates[i]} className={cn("rounded-md py-1.5 font-semibold", dates[i] === today ? "bg-primary text-primary-foreground" : "text-foreground")}>{format(d, "EEE d")}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.hour}>
                    <th scope="row" className="whitespace-nowrap text-left font-medium text-muted-foreground">{clockLabel(`${row.hour}:00`)}</th>
                    {row.cells.map((cell, i) => (
                      <td key={dates[i]} title={cell.detail} className={cn("h-11 rounded-md px-1 text-center align-middle font-semibold", STYLE[cell.state])}>
                        {LABEL[cell.state]}
                        {cell.detail && <span className="block truncate text-[10px] font-medium">{cell.detail}</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function TeacherPersonalDialog({ box, logins, onSaved, onClose, onSendForm }: {
  box: TeacherBox;
  /** Teacher logins this form can be joined to: those without a form, and its own. */
  logins: { id: string; name: string }[];
  onSaved: () => void;
  onClose: () => void;
  onSendForm: () => void;
}) {
  const { toast } = useToast();
  const [detail, setDetail] = useState<TeacherPersonalDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hours, setHours] = useState<WorkingHour[]>([]);
  const [login, setLogin] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!box.detailId) return;
    let live = true;
    getTeacherPersonal(box.detailId).then(
      (d) => {
        if (!live) return;
        setDetail(d);
        setHours(d.workingHours);
        setLogin(d.teacherProfileId ?? "");
      },
      (err) => live && setError(userMessage(err, "Could not load the details."))
    );
    return () => {
      live = false;
    };
  }, [box.detailId]);

  async function save() {
    const problem = workingHoursProblem(hours);
    if (problem) return setError(problem);
    setBusy(true);
    setError(null);
    try {
      await updateTeacherDetail(box.detailId!, { teacherProfileId: login || null, workingHours: hours });
      toast({ variant: "success", title: "Teacher details saved" });
      onSaved();
    } catch (err) {
      setError(userMessage(err, "Could not save."));
      setBusy(false);
    }
  }

  async function openCard() {
    try {
      await downloadAadhaarCard(detail!.id, detail!.aadhaarFileName);
    } catch (err) {
      setError(userMessage(err, "Could not download the Aadhaar card."));
    }
  }

  const facts: [string, React.ReactNode][] = detail
    ? [
        ["Name", detail.fullName],
        ["Mobile / WhatsApp", <WhatsAppLink key="p" phone={detail.phone} />],
        ["Husband's or father's name", detail.guardianName ?? "Not given"],
        ["City", detail.city],
        ["Postal address", <span key="a" className="whitespace-pre-line">{detail.postalAddress}</span>],
        ["Aadhaar number", detail.aadhaarNumber?.replace(/(\d{4})(?=\d)/g, "$1 ") ?? "Can't be read any more. Please see the card."],
        ["Form received", formatDate(detail.submittedAtUtc, "long")],
      ]
    : [];

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{box.name}: personal details</DialogTitle>
          <DialogDescription>Private. Only admins can open this, and each view is recorded.</DialogDescription>
        </DialogHeader>
        {!box.detailId ? (
          <div className="flex flex-col items-start gap-3 text-sm">
            <p>{box.name} has not sent the teacher form yet.</p>
            <Button onClick={onSendForm}>Get the form link</Button>
          </div>
        ) : !detail ? (
          error ? <p className="text-sm font-medium text-destructive">{error}</p> : <Loader2 className="mx-auto my-8 h-6 w-6 animate-spin text-muted-foreground" aria-label="Loading" />
        ) : (
          <>
            <dl className="grid grid-cols-1 gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
              {facts.map(([label, value]) => (
                <div key={label} className={label === "Postal address" ? "sm:col-span-2" : undefined}>
                  <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
                  <dd className="mt-0.5 break-words font-semibold text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
            <Button variant="outline" size="sm" className="self-start" onClick={openCard}><Download className="h-4 w-4" /> Aadhaar card</Button>
            <div className="grid gap-1.5">
              <Label htmlFor="td-login">Teacher login</Label>
              <select id="td-login" className="h-10 rounded-md border border-input bg-background px-3 text-sm" value={login} onChange={(e) => setLogin(e.target.value)}>
                <option value="">No login yet</option>
                {logins.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
              <p className="text-xs text-muted-foreground">Joins this form to the teacher&apos;s classes, so the calendar shows full slots.</p>
            </div>
            <div className="grid gap-1.5">
              <p className="text-sm font-medium">Working hours</p>
              <WorkingHoursEditor value={hours} onChange={setHours} />
            </div>
            {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
            <DialogFooter className="gap-2 sm:justify-between">
              <Button variant="outline" className="text-destructive hover:text-destructive" onClick={() => setDeleting(true)}><Trash2 className="h-4 w-4" /> Delete form</Button>
              <Button disabled={busy} onClick={save}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Save</Button>
            </DialogFooter>
          </>
        )}
        <ConfirmDialog
          open={deleting}
          onOpenChange={setDeleting}
          destructive
          title={`Delete ${box.name}'s form?`}
          description="The address, Aadhaar number, Aadhaar card and working hours are removed for good. The teacher can then fill in the form again. Their login and classes are not changed."
          confirmLabel="Delete form"
          onConfirm={async () => {
            await deleteTeacherDetail(box.detailId!);
            toast({ variant: "success", title: "Form deleted" });
            onSaved();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

export function TeacherFormLinkDialog({ onClose }: { onClose: () => void }) {
  const { toast } = useToast();
  const { data, error, reload } = useApiData<{ token: string } | null>(() => getTeacherFormToken(), null);
  const [replaced, setReplaced] = useState<string | null>(null);
  const [replacing, setReplacing] = useState(false);
  const token = replaced ?? data?.token;
  const url = token ? `${window.location.origin}/teacher-form/${token}` : "";
  const message = `Please fill in your teacher details for ACE Education (I): ${url}`;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Teacher form link</DialogTitle>
          <DialogDescription>Send this one link to all your teachers. Each form they send appears here as a teacher box.</DialogDescription>
        </DialogHeader>
        {error ? (
          <ErrorState title="Couldn't get the link" description={error} onRetry={reload} />
        ) : (
          <>
            <Input readOnly aria-label="Form link" value={url} placeholder="Loading…" onFocus={(e) => e.target.select()} />
            <div className="flex flex-wrap gap-2">
              <Button
                disabled={!url}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(url);
                    toast({ variant: "success", title: "Link copied" });
                  } catch {
                    toast({ variant: "error", title: "Couldn't copy. Select the link and copy it." });
                  }
                }}
              >
                <Copy className="h-4 w-4" /> Copy link
              </Button>
              {url && (
                <Button asChild variant="outline">
                  <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
                </Button>
              )}
            </div>
            <button type="button" className="self-start text-xs font-semibold text-muted-foreground underline" onClick={() => setReplacing(true)}>Make a new link</button>
          </>
        )}
        <ConfirmDialog
          open={replacing}
          onOpenChange={setReplacing}
          title="Make a new link?"
          description="The old link stops working. Teachers who have not filled in the form will need the new one."
          confirmLabel="Make a new link"
          onConfirm={async () => setReplaced((await newTeacherFormToken()).token)}
        />
      </DialogContent>
    </Dialog>
  );
}
