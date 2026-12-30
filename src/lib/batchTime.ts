/**
 * A batch's weekly class time is kept in India time unless the batch has its own zone (families
 * abroad). The API takes India batches' slots in UTC, and other batches' slots in their own zone
 * so that daylight saving doesn't move the class.
 */
import { utcIsoToZonedDateTime } from "@/lib/datetime";
import { istSlotInZone, weeklySlotIn } from "@/lib/familyTime";

const INDIA = "Asia/Kolkata";
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** An empty value means India. */
export const BATCH_ZONES = [
  { value: "", short: "IST", label: "India (IST)" },
  { value: "America/Los_Angeles", short: "PT", label: "US Pacific (PST/PDT)" },
  { value: "America/Denver", short: "MT", label: "US Mountain (MST/MDT)" },
  { value: "America/Chicago", short: "CT", label: "US Central (CST/CDT)" },
  { value: "America/New_York", short: "ET", label: "US Eastern (EST/EDT)" },
  { value: "Europe/London", short: "UK", label: "United Kingdom (GMT/BST)" },
  { value: "Asia/Dubai", short: "Gulf", label: "Gulf (GST)" },
  { value: "Asia/Singapore", short: "SGT", label: "Singapore / Malaysia" },
  { value: "Australia/Sydney", short: "Sydney", label: "Australia East (AEST/AEDT)" },
];

export const zoneShort = (zone: string | null | undefined) => BATCH_ZONES.find((z) => z.value === (zone ?? ""))?.short ?? zone ?? "IST";

/** A weekday (0 = Sunday) and "HH:mm" as the schedule editor shows them, in the API's form. */
export function slotToApi(day: number, time: string, zone: string | null | undefined): { dayOfWeek: number; startTimeUtc: string } {
  if (zone) return { dayOfWeek: day, startTimeUtc: `${time}:00` };
  const [h, m] = time.split(":").map(Number);
  let minutes = h * 60 + m - (5 * 60 + 30); // India has no daylight saving
  let dayOfWeek = day;
  if (minutes < 0) {
    minutes += 24 * 60;
    dayOfWeek = (day + 6) % 7;
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return { dayOfWeek, startTimeUtc: `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}:00` };
}

/** The weekday and time of an existing class, on the batch's own clock. */
export function slotFromUtc(iso: string, zone: string | null | undefined): { day: number; time: string } {
  const { date, time } = utcIsoToZonedDateTime(iso, zone || INDIA);
  return { day: new Date(`${date}T00:00:00Z`).getUTCDay(), time };
}

/** What a slot is for each family elsewhere (and in India, for a batch abroad); empty if the same. */
export function slotHints(day: number, time: string, zone: string | null | undefined, familyZones: string[]): string[] {
  if (!zone) return familyZones.map((z) => istSlotInZone(day, time, z)).filter((t): t is string => !!t);
  const hints = [INDIA, ...familyZones.filter((z) => z !== zone)].map((z) => {
    const there = weeklySlotIn(WEEKDAYS[day], time, zone, z);
    return there && (there.day !== WEEKDAYS[day] || there.time !== time) ? `${there.day} ${there.time} ${z === INDIA ? "IST" : zoneShort(z)}` : "";
  });
  return Array.from(new Set(hints.filter(Boolean)));
}
