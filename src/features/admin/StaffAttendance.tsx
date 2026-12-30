import { useEffect, useState } from "react";
import { Loader2, Users } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ATTENDANCE_OPTIONS,
  getStaffDay,
  getStaffSummary,
  localToday,
  saveStaffDay,
  type AttendanceMarkStatus,
  type StaffDayRow,
  type StaffSummaryRow,
} from "@/api/staffAttendance";
import { toast } from "@/hooks/use-toast";
import { apiEnabled, userMessage } from "@/lib/api";

const DEMO_STAFF: StaffDayRow[] = [
  { userId: "demo-karan", name: "Karan Mehta", role: "Teacher", status: "Present", note: null },
  { userId: "demo-priya", name: "Priya Menon", role: "Admission", status: "Present", note: null },
  { userId: "demo-meera", name: "Meera Nair", role: "Coordinator", status: "HalfDay", note: null },
  { userId: "demo-sanjay", name: "Sanjay Iyer", role: "IT Admin", status: null, note: null },
];
const DEMO_SUMMARY: StaffSummaryRow[] = [
  { userId: "demo-karan", name: "Karan Mehta", role: "Teacher", present: 19, absent: 1, halfDay: 0, leave: 2 },
  { userId: "demo-priya", name: "Priya Menon", role: "Admission", present: 21, absent: 0, halfDay: 1, leave: 0 },
  { userId: "demo-meera", name: "Meera Nair", role: "Coordinator", present: 18, absent: 0, halfDay: 2, leave: 2 },
  { userId: "demo-sanjay", name: "Sanjay Iyer", role: "IT Admin", present: 20, absent: 2, halfDay: 0, leave: 0 },
];
/** Demo mode: marks saved in this tab, by date. */
const demoSaved: Record<string, StaffDayRow[]> = {};

export default function StaffAttendancePage() {
  const [tab, setTab] = useState<"day" | "month">("day");
  const [date, setDate] = useState(localToday);
  const [month, setMonth] = useState(() => localToday().slice(0, 7));
  const [rows, setRows] = useState<StaffDayRow[]>([]);
  const [summary, setSummary] = useState<StaffSummaryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setRows([]);
    setSummary([]);
    const load =
      tab === "day"
        ? (apiEnabled() ? getStaffDay(date) : Promise.resolve(demoSaved[date] ?? DEMO_STAFF)).then((r) => !cancelled && setRows(r))
        : (apiEnabled() ? getStaffSummary(month) : Promise.resolve(DEMO_SUMMARY)).then((r) => !cancelled && setSummary(r));
    load
      .catch((err) => !cancelled && setError(userMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [tab, date, month, version]);

  const setStatus = (userId: string, status: AttendanceMarkStatus) =>
    setRows((prev) => prev.map((r) => (r.userId === userId ? { ...r, status } : r)));

  async function save() {
    const marks = rows.flatMap((r) => (r.status ? [{ userId: r.userId, status: r.status, note: r.note ?? undefined }] : []));
    if (marks.length === 0) {
      toast({ variant: "error", title: "Mark at least one person first" });
      return;
    }
    setBusy(true);
    try {
      if (apiEnabled()) await saveStaffDay(date, marks);
      else demoSaved[date] = rows;
      toast({ variant: "success", title: "Attendance saved" });
    } catch (err) {
      toast({ variant: "error", title: "Couldn't save attendance", description: userMessage(err) });
    } finally {
      setBusy(false);
    }
  }

  const empty = tab === "day" ? rows.length === 0 : summary.length === 0;

  return (
    <Tabs value={tab} onValueChange={(v) => setTab(v as "day" | "month")}>
      <PageHeader eyebrow="Team" title="Staff Attendance" description="Mark each day's attendance and review the month." />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <TabsList>
          <TabsTrigger value="day">Daily mark</TabsTrigger>
          <TabsTrigger value="month">Monthly summary</TabsTrigger>
        </TabsList>
        {tab === "day" ? (
          <Input aria-label="Date" type="date" className="w-44" max={localToday()} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        ) : (
          <Input aria-label="Month" type="month" className="w-44" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
        )}
      </div>

      <TabsContent value={tab} className="mt-0">
      {loading ? (
        <Loader2 className="mx-auto my-12 h-6 w-6 animate-spin text-muted-foreground" />
      ) : error ? (
        <ErrorState title="Couldn't load attendance" description={error} onRetry={() => setVersion((v) => v + 1)} />
      ) : empty ? (
        <EmptyState icon={Users} title="No active staff found" />
      ) : tab === "day" ? (
        <>
          <div className="mb-3 flex justify-end">
            <Button size="sm" variant="outline" onClick={() => setRows((prev) => prev.map((r) => ({ ...r, status: r.status ?? "Present" })))}>
              Mark the rest present
            </Button>
          </div>
          <Card className="divide-y p-0">
            {rows.map((r) => (
              <div key={r.userId} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold">{r.name}</p>
                  <p className="text-xs text-muted-foreground">{r.role}{r.status ? "" : " · not marked"}</p>
                </div>
                <div className="flex flex-wrap gap-1" role="group" aria-label={`Attendance for ${r.name}`}>
                  {ATTENDANCE_OPTIONS.map((o) => (
                    <Button key={o.value} size="sm" variant={r.status === o.value ? "default" : "outline"} aria-pressed={r.status === o.value} onClick={() => setStatus(r.userId, o.value)}>
                      {o.label}
                    </Button>
                  ))}
                </div>
              </div>
            ))}
          </Card>
          <Button className="mt-4 w-full sm:w-auto" disabled={busy} onClick={() => void save()}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Save attendance
          </Button>
        </>
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="p-3">Name</th>
                <th className="p-3">Present</th>
                <th className="p-3">Absent</th>
                <th className="p-3">Half day</th>
                <th className="p-3">Leave</th>
              </tr>
            </thead>
            <tbody>
              {summary.map((s) => (
                <tr key={s.userId} className="border-b last:border-0">
                  <td className="p-3 font-medium">{s.name}</td>
                  <td className="p-3">{s.present}</td>
                  <td className="p-3">{s.absent}</td>
                  <td className="p-3">{s.halfDay}</td>
                  <td className="p-3">{s.leave}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      </TabsContent>
    </Tabs>
  );
}
