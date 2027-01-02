import { useMemo, useState } from "react";
import { addDays, format, isToday, startOfWeek } from "date-fns";
import type { ClassSession } from "@/types";
import { SESSION_STATUS_LABEL } from "@/components/StatusBadge";
import { holidayNameFromReason } from "@/lib/cancelledBy";
import { cn, formatTimeLabel } from "@/lib/utils";

/** One colour per teacher, so each teacher's classes stand out at a glance. */
const TEACHER_COLORS = [
  "bg-sky-100 text-sky-950 dark:bg-sky-900/60 dark:text-sky-50",
  "bg-orange-100 text-orange-950 dark:bg-orange-900/60 dark:text-orange-50",
  "bg-emerald-100 text-emerald-950 dark:bg-emerald-900/60 dark:text-emerald-50",
  "bg-violet-100 text-violet-950 dark:bg-violet-900/60 dark:text-violet-50",
  "bg-rose-100 text-rose-950 dark:bg-rose-900/60 dark:text-rose-50",
  "bg-amber-100 text-amber-950 dark:bg-amber-900/60 dark:text-amber-50",
  "bg-teal-100 text-teal-950 dark:bg-teal-900/60 dark:text-teal-50",
  "bg-slate-200 text-slate-950 dark:bg-slate-700 dark:text-slate-50",
];

function endTime(start: string, minutes: number): string {
  const [h, m] = start.split(":").map(Number);
  const total = (h * 60 + m + minutes) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** The week as a paper timetable: times down the side, days across, and student, course and teacher in each box. */
export function WeekTimetable({
  sessions,
  cursor,
  onSessionClick,
}: {
  sessions: ClassSession[];
  cursor: Date;
  onSessionClick?: (session: ClassSession) => void;
}) {
  const [teacherId, setTeacherId] = useState<string | null>(null);
  const days = useMemo(() => {
    const monday = startOfWeek(cursor, { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  }, [cursor]);
  const keys = days.map((d) => format(d, "yyyy-MM-dd"));

  const week = sessions.filter((s) => keys.includes(s.date));
  const classes = week.filter((s) => s.status !== "holiday" && s.status !== "leave");
  const teachers = useMemo(() => {
    const names = new Map(sessions.filter((s) => s.teacherId && s.status !== "holiday").map((s) => [s.teacherId, s.teacherName]));
    return [...names].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [sessions]);
  const colorOf = (id: string) => TEACHER_COLORS[Math.max(0, teachers.findIndex((t) => t.id === id)) % TEACHER_COLORS.length];

  const inWeek = teachers.filter((t) => classes.some((s) => s.teacherId === t.id));
  // A teacher picked in one week may have no classes in the next: show everyone again instead of an empty page.
  const active = inWeek.some((t) => t.id === teacherId) ? teacherId : null;
  const shown = active ? classes.filter((s) => s.teacherId === active) : classes;
  const slots = [...new Map(shown.map((s) => [`${s.startTime}|${s.duration}`, s])).values()].sort(
    (a, b) => a.startTime.localeCompare(b.startTime) || a.duration - b.duration
  );

  function dayNote(key: string): string | null {
    const off = week.filter((s) => s.date === key && s.status === "holiday");
    const holiday = off.find((s) => s.id.startsWith("holiday-")) ?? off[0];
    if (holiday) return `Holiday: ${holiday.id.startsWith("holiday-") ? holiday.title : holidayNameFromReason(holiday.cancellationReason) ?? holiday.title}`;
    const away = [...new Set(week.filter((s) => s.date === key && s.status === "leave" && (!active || s.teacherId === active)).map((s) => s.teacherName))];
    return away.length > 0 ? `On leave: ${away.join(", ")}` : null;
  }

  return (
    <div className="flex flex-col gap-3">
      {inWeek.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Show one teacher">
          {[{ id: null, name: "All teachers" }, ...inWeek].map((t) => (
            <button
              key={t.id ?? "all"}
              type="button"
              aria-pressed={active === t.id}
              onClick={() => setTeacherId(t.id)}
              className={cn(
                "min-h-9 rounded-full border-2 px-3 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                t.id ? colorOf(t.id) : "bg-muted text-foreground",
                active === t.id ? "border-primary" : "border-transparent"
              )}
            >
              {t.name}
            </button>
          ))}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border" tabIndex={0} role="region" aria-label="Weekly timetable">
        <table className="w-full min-w-[900px] table-fixed border-collapse text-center text-xs">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 w-24 border-b border-r border-border bg-muted px-2 py-2.5 font-bold text-foreground">
                Time
              </th>
              {days.map((d, i) => (
                <th
                  key={keys[i]}
                  scope="col"
                  aria-current={isToday(d) ? "date" : undefined}
                  className={cn("border-b border-r border-border bg-muted px-1 py-2.5 font-bold text-foreground last:border-r-0", isToday(d) && "shadow-[inset_0_-3px_0_hsl(var(--primary))]")}
                >
                  {format(d, "EEEE")}
                  <span className="block text-[11px] font-medium text-muted-foreground">{format(d, "d MMM")}</span>
                  {dayNote(keys[i]) && <span className="mt-0.5 block break-words text-[11px] font-semibold text-destructive">{dayNote(keys[i])}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {slots.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-sm text-muted-foreground">
                  No classes this week.
                </td>
              </tr>
            )}
            {slots.map((slot) => (
              <tr key={`${slot.startTime}|${slot.duration}`}>
                <th scope="row" className="sticky left-0 z-10 border-b border-r border-border bg-card px-2 py-2 font-semibold text-foreground">
                  {formatTimeLabel(slot.startTime)} –<br />
                  {formatTimeLabel(endTime(slot.startTime, slot.duration))}
                </th>
                {keys.map((key) => (
                  <td key={key} className="border-b border-r border-border p-1 align-top last:border-r-0">
                    <div className="flex flex-col gap-1">
                      {shown
                        .filter((s) => s.date === key && s.startTime === slot.startTime && s.duration === slot.duration)
                        .map((s) => {
                          const course = s.courseName ?? (s.type === "demo" ? "Demo" : null);
                          const off = s.status === "cancelled" || s.status === "rescheduled";
                          return (
                            <button
                              key={s.id}
                              type="button"
                              title={s.title}
                              onClick={() => onSessionClick?.(s)}
                              className={cn(
                                "flex w-full min-w-0 flex-col items-center rounded-md px-1.5 py-1.5 leading-snug hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                colorOf(s.teacherId),
                                off && "opacity-70"
                              )}
                            >
                              <span className={cn("max-w-full break-words text-[13px] font-bold", off && "line-through")}>
                                {s.studentNames?.length ? s.studentNames.join(", ") : s.title}
                              </span>
                              {course && <span className="max-w-full break-words">({course})</span>}
                              <span className="max-w-full break-words font-semibold">{s.teacherName}</span>
                              {s.status !== "scheduled" && s.status !== "demo" && (
                                <span className="mt-0.5 rounded bg-background/80 px-1.5 text-[11px] font-semibold text-foreground">{SESSION_STATUS_LABEL[s.status]}</span>
                              )}
                            </button>
                          );
                        })}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
