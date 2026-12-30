import { utcIsoToZonedDateTime } from "@/lib/datetime";
import type { WorkingHour } from "@/api/teacherDetails";

const INDIA = "Asia/Kolkata";
export const WEEK = [
  { day: 1, label: "Monday" },
  { day: 2, label: "Tuesday" },
  { day: 3, label: "Wednesday" },
  { day: 4, label: "Thursday" },
  { day: 5, label: "Friday" },
  { day: 6, label: "Saturday" },
  { day: 0, label: "Sunday" },
];

export type SlotState = "full" | "free" | "leave" | "holiday" | "off";
export interface Slot {
  state: SlotState;
  /** What fills it: "5:00 PM Senior Phonics". */
  detail?: string;
}

export interface BusyClass {
  startUtc: string;
  endUtc: string;
  name: string;
}

const minutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

/** The class in India time, as a date and minutes from midnight. A class past midnight is cut there. */
function place(c: BusyClass) {
  const start = utcIsoToZonedDateTime(c.startUtc, INDIA);
  const end = utcIsoToZonedDateTime(c.endUtc, INDIA);
  return { date: start.date, from: minutes(start.time), to: end.date === start.date ? minutes(end.time) : 24 * 60, time: start.time, name: c.name };
}

const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

/**
 * One row per hour and one cell per date. An hour is full when any part of it is taught, and free
 * when any part of it is inside the teacher's working hours. Rows cover the working hours and the
 * week's classes, so nothing booked is ever hidden.
 */
export function weekSlots(
  dates: string[],
  hours: WorkingHour[],
  classes: BusyClass[],
  closed: { isLeave: (date: string) => boolean; isHoliday: (date: string) => boolean }
): { hour: number; cells: Slot[] }[] {
  const busy = classes.map(place).filter((c) => dates.includes(c.date));
  const spans = [...hours.map((h) => [minutes(h.from), minutes(h.to)]), ...busy.map((c) => [c.from, c.to])];
  if (spans.length === 0) return [];
  const first = Math.floor(Math.min(...spans.map((s) => s[0])) / 60);
  const last = Math.ceil(Math.max(...spans.map((s) => s[1])) / 60);

  return Array.from({ length: last - first }, (_, i) => first + i).map((hour) => ({
    hour,
    cells: dates.map((date): Slot => {
      const from = hour * 60;
      const overlaps = (a: number, b: number) => a < from + 60 && b > from;
      const taught = busy.filter((c) => c.date === date && overlaps(c.from, c.to));
      if (taught.length > 0) return { state: "full", detail: taught.map((c) => c.name).join(", ") };
      if (closed.isHoliday(date)) return { state: "holiday" };
      if (closed.isLeave(date)) return { state: "leave" };
      return { state: hours.some((h) => h.day === weekday(date) && overlaps(minutes(h.from), minutes(h.to))) ? "free" : "off" };
    }),
  }));
}

/** The first thing wrong with the hours, in words, or null. */
export function workingHoursProblem(hours: WorkingHour[]): string | null {
  if (hours.length === 0) return "Choose at least one working day.";
  for (const h of hours) {
    const label = WEEK.find((d) => d.day === h.day)?.label;
    if (!h.from || !h.to) return `Enter the start and end time for ${label}.`;
    if (h.from >= h.to) return `${label}: the end time must be after the start time.`;
  }
  return null;
}
