import { useEffect, useState } from "react";
import { CalendarCheck, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ATTENDANCE_OPTIONS, getMyAttendance, localToday, type MyAttendanceDay } from "@/api/staffAttendance";
import { apiEnabled, userMessage } from "@/lib/api";
import { formatDate } from "@/lib/utils";

const VARIANT = { Present: "success", Absent: "destructive", HalfDay: "warning", Leave: "muted" } as const;

/** Demo mode: every weekday of the month so far, with one half day and one leave. */
function demoAttendance(month: string): MyAttendanceDay[] {
  const today = localToday();
  const days: MyAttendanceDay[] = [];
  for (let d = 31; d >= 1; d--) {
    const date = `${month}-${String(d).padStart(2, "0")}`;
    const parsed = new Date(`${date}T00:00:00Z`);
    // Also drops days a short month doesn't have (e.g. 31 June).
    if (date > today || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) continue;
    if (parsed.getUTCDay() === 0 || parsed.getUTCDay() === 6) continue;
    const near = (n: number) => d >= n && d < n + 3 && parsed.getUTCDay() === 3;
    days.push(
      near(8) ? { date, status: "HalfDay", note: "Left at noon" } : near(15) ? { date, status: "Leave", note: "Family function" } : { date, status: "Present", note: null }
    );
  }
  return days;
}

/** A staff member's own attendance, read only. */
export default function MyAttendance() {
  const [month, setMonth] = useState(() => localToday().slice(0, 7));
  const [days, setDays] = useState<MyAttendanceDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setDays([]);
    (apiEnabled() ? getMyAttendance(month) : Promise.resolve(demoAttendance(month)))
      .then((r) => !cancelled && setDays(r))
      .catch((err) => !cancelled && setError(userMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [month, version]);

  return (
    <div>
      <PageHeader eyebrow="Me" title="My Attendance" description="The days marked for you by your admin." />
      <Input aria-label="Month" type="month" className="mb-4 w-44" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />

      {loading ? (
        <Loader2 className="mx-auto my-12 h-6 w-6 animate-spin text-muted-foreground" />
      ) : error ? (
        <ErrorState title="Couldn't load your attendance" description={error} onRetry={() => setVersion((v) => v + 1)} />
      ) : days.length === 0 ? (
        <EmptyState icon={CalendarCheck} title="Nothing marked for this month" />
      ) : (
        <>
          <div className="mb-3 flex flex-wrap gap-2">
            {ATTENDANCE_OPTIONS.map((o) => (
              <Badge key={o.value} variant={VARIANT[o.value]}>
                {o.label}: {days.filter((d) => d.status === o.value).length}
              </Badge>
            ))}
          </div>
          <Card className="divide-y p-0">
            {days.map((d) => (
              <div key={d.date} className="flex items-center justify-between gap-3 p-4 text-sm">
                <div>
                  <p className="font-medium">{formatDate(d.date)}</p>
                  {d.note && <p className="text-muted-foreground">{d.note}</p>}
                </div>
                <Badge variant={VARIANT[d.status]}>{ATTENDANCE_OPTIONS.find((o) => o.value === d.status)?.label}</Badge>
              </div>
            ))}
          </Card>
        </>
      )}
    </div>
  );
}
