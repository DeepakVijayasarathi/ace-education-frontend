import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  addDays,
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ClassSession, SessionStatus } from "@/types";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SESSION_STATUS_COLOR, SESSION_STATUS_LABEL, SESSION_STATUS_TEXT } from "@/components/StatusBadge";
import { cn, formatTimeLabel } from "@/lib/utils";
import { holidayNameFromReason } from "@/lib/cancelledBy";
import { WeekTimetable } from "@/components/WeekTimetable";

interface CalendarBoardProps {
  sessions: ClassSession[];
  initialMonth?: Date;
  onSessionClick?: (session: ClassSession) => void;
  legendStatuses?: SessionStatus[];
  /** Called whenever the shown month changes, so the page can load just that month's classes. */
  onMonthChange?: (month: Date) => void;
  /** Staff and teacher calendars: open on the weekly timetable, with a switch to the month. */
  timetable?: boolean;
}

const DEFAULT_LEGEND: SessionStatus[] = ["scheduled", "completed", "cancelled", "noshow", "demo", "rescheduled", "holiday", "leave"];

/** Every class on one day, opened from "+N more" or, on a phone, from the day itself. */
function DayPopover({
  day,
  sessions,
  onSessionClick,
  children,
}: {
  day: Date;
  sessions: ClassSession[];
  onSessionClick?: (session: ClassSession) => void;
  children: ReactNode;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent align="start" collisionPadding={12} className="w-64 p-2">
        <p className="px-1 pb-1.5 text-xs font-bold text-foreground">{format(day, "EEEE, MMM d")}</p>
        <div className="flex max-h-64 flex-col gap-1 overflow-y-auto">
          {sessions.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSessionClick?.(s)}
              title={s.title}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-xs font-medium transition-transform hover:scale-[1.02]",
                SESSION_STATUS_COLOR[s.status],
                SESSION_STATUS_TEXT[s.status]
              )}
            >
              <span className="min-w-0 flex-1 truncate">
                {s.status === "holiday" ? "" : `${formatTimeLabel(s.startTime)} `}
                {s.title}
              </span>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function CalendarBoard({ sessions, initialMonth, onSessionClick, legendStatuses = DEFAULT_LEGEND, onMonthChange, timetable = false }: CalendarBoardProps) {
  const [cursor, setCursor] = useState(initialMonth ?? new Date());
  const [view, setView] = useState<"week" | "month">(timetable ? "week" : "month");
  const monday = startOfWeek(cursor, { weekStartsOn: 1 });
  const move = (by: 1 | -1) => setCursor((c) => (view === "week" ? addWeeks(c, by) : by === 1 ? addMonths(c, 1) : subMonths(c, 1)));
  const onMonthChangeRef = useRef(onMonthChange);
  onMonthChangeRef.current = onMonthChange;
  useEffect(() => {
    onMonthChangeRef.current?.(cursor);
  }, [cursor]);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor));
    const end = endOfWeek(endOfMonth(cursor));
    const arr: Date[] = [];
    let d = start;
    while (d <= end) {
      arr.push(d);
      d = addDays(d, 1);
    }
    return arr;
  }, [cursor]);

  const sessionsByDay = useMemo(() => {
    const map = new Map<string, ClassSession[]>();
    for (const s of sessions) {
      const key = s.date;
      map.set(key, [...(map.get(key) ?? []), s]);
    }
    return map;
  }, [sessions]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* aria-live: Prev/Next/Today swap this text without moving focus — without it, a
            screen-reader user who clicked "Next month" has no way to know the grid changed
            unless they re-navigate back to this heading. */}
        <h3 className="text-lg font-bold tracking-tight" aria-live="polite">{view === "week" ? `${format(monday, "d MMM")} – ${format(addDays(monday, 6), "d MMM yyyy")}` : format(cursor, "MMMM yyyy")}</h3>
        <div className="flex flex-wrap items-center gap-1.5">
          {timetable &&
            (["week", "month"] as const).map((v) => (
              <Button key={v} variant={view === v ? "default" : "outline"} size="sm" className="h-8" aria-pressed={view === v} onClick={() => setView(v)}>
                {v === "week" ? "Timetable" : "Month"}
              </Button>
            ))}
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            aria-label={`Previous ${view}`}
            title={`Previous ${view}`}
            onClick={() => move(-1)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" className="h-8" onClick={() => setCursor(new Date())}>
            Today
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            aria-label={`Next ${view}`}
            title={`Next ${view}`}
            onClick={() => move(1)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {view === "week" && <WeekTimetable sessions={sessions} cursor={cursor} onSessionClick={onSessionClick} />}

      <div className={cn("overflow-hidden rounded-xl border border-border", view === "week" && "hidden")}>
        <div className="grid grid-cols-7 bg-muted/50 text-center text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="py-2">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {days.map((day) => {
            const key = format(day, "yyyy-MM-dd");
            const allDaySessions = sessionsByDay.get(key) ?? [];
            // A holiday day: the holiday itself plus any classes cancelled because of it (those carry
            // status "holiday" too). The whole day is greyed with a "Holiday" label and those
            // not-held classes are collapsed to a count, so it never reads as a wall of cancellations.
            // A class still Scheduled on a holiday (a data problem) stays visible.
            const holidayEvents = allDaySessions.filter((s) => s.status === "holiday");
            const isHoliday = holidayEvents.length > 0;
            const holidayEvent = holidayEvents.find((s) => s.id.startsWith("holiday-")) ?? holidayEvents[0];
            const holidayName = holidayEvent ? (holidayEvent.id.startsWith("holiday-") ? holidayEvent.title : holidayNameFromReason(holidayEvent.cancellationReason)) : null;
            const notHeldCount = holidayEvents.filter((s) => !s.id.startsWith("holiday-")).length;
            const daySessions = isHoliday ? allDaySessions.filter((s) => s.status !== "holiday") : allDaySessions;
            const inMonth = isSameMonth(day, cursor);
            const dayLabel = [
              format(day, "EEEE, MMM d"),
              isHoliday && (holidayName ? `holiday, ${holidayName}` : "holiday"),
              daySessions.length > 0 && `${daySessions.length} ${daySessions.length === 1 ? "class" : "classes"}`,
            ]
              .filter(Boolean)
              .join(": ");
            return (
              <div
                key={key}
                className={cn(
                  "min-h-[76px] min-w-0 border-b border-r border-border p-1 sm:min-h-[104px] sm:p-1.5 last:border-r-0",
                  !inMonth && "bg-muted/20",
                  isToday(day) && "bg-primary/5",
                  isHoliday && "bg-muted/80 grayscale"
                )}
              >
                <div className="flex items-center justify-between px-0.5">
                  <span
                    className={cn(
                      "text-xs font-semibold",
                      !inMonth && "text-muted-foreground",
                      isToday(day) && "flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground"
                    )}
                  >
                    {format(day, "d")}
                  </span>
                </div>
                {/* A phone cell is ~45px wide, too narrow for a title: show coloured dots and a count
                    that open the day's list instead. */}
                {allDaySessions.length > 0 && (
                  <DayPopover day={day} sessions={isHoliday && holidayEvent ? [holidayEvent, ...allDaySessions.filter((s) => s !== holidayEvent)] : allDaySessions} onSessionClick={onSessionClick}>
                    <button
                      type="button"
                      aria-label={dayLabel}
                      className="mt-1 flex min-h-11 w-full flex-col items-center justify-center gap-1 rounded-lg bg-muted/70 px-0.5 py-1 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:hidden"
                    >
                      <span className="flex justify-center gap-0.5">
                        {(isHoliday && holidayEvent ? [holidayEvent, ...daySessions] : daySessions).slice(0, 3).map((s) => (
                          <span key={s.id} className={cn("h-2 w-2 rounded-full", SESSION_STATUS_COLOR[s.status])} />
                        ))}
                      </span>
                      <span className="text-[11px] font-bold leading-none text-foreground">{isHoliday && daySessions.length === 0 ? "Off" : daySessions.length}</span>
                    </button>
                  </DayPopover>
                )}
                <div className="mt-1 hidden flex-col gap-1 sm:flex">
                  {isHoliday && holidayEvent && (
                    <button
                      onClick={() => onSessionClick?.(holidayEvent)}
                      title={holidayName ? `Holiday — ${holidayName}` : "Holiday"}
                      className="flex w-full min-w-0 flex-col items-start overflow-hidden rounded-md border border-border bg-background/70 px-1.5 py-1 text-left"
                    >
                      <span className="max-w-full truncate text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Holiday</span>
                      {holidayName && <span className="max-w-full truncate text-[11px] font-medium text-muted-foreground">{holidayName}</span>}
                      {notHeldCount > 0 && (
                        <span className="max-w-full truncate text-[11px] text-muted-foreground">
                          {notHeldCount} {notHeldCount === 1 ? "class" : "classes"} not held
                        </span>
                      )}
                    </button>
                  )}
                  {daySessions.slice(0, 3).map((s) => (
                    <button
                      key={s.id}
                      onClick={() => onSessionClick?.(s)}
                      title={s.title}
                      className={cn(
                        "flex items-center gap-1 rounded-md px-1.5 py-0.5 text-left text-[11px] [@media(pointer:coarse)]:min-h-9 font-medium transition-transform hover:scale-[1.02]",
                        SESSION_STATUS_COLOR[s.status],
                        SESSION_STATUS_TEXT[s.status]
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate">
                        {formatTimeLabel(s.startTime)} {s.title}
                      </span>
                    </button>
                  ))}
                  {daySessions.length > 3 && (
                    <DayPopover day={day} sessions={daySessions} onSessionClick={onSessionClick}>
                      <button type="button" className="px-1.5 text-left text-[11px] [@media(pointer:coarse)]:min-h-9 font-semibold text-muted-foreground hover:text-foreground hover:underline">
                        +{daySessions.length - 3} more
                      </button>
                    </DayPopover>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-muted/40 px-3 py-2.5", view === "week" && "hidden")}>
        {legendStatuses.map((status) => (
          <div key={status} className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <span className={cn("h-2 w-2 rounded-full", SESSION_STATUS_COLOR[status])} />
            {SESSION_STATUS_LABEL[status]}
          </div>
        ))}
      </div>
    </div>
  );
}
