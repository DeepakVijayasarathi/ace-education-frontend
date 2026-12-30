import type { ApiEnrollmentForm } from "@/api/parentPortal";
import { weeklySlotIn, zoneOffsetMinutes } from "@/lib/familyTime";
import { SCHEDULE_DAYS, readSchedulePreference, splitSlots } from "@/lib/schedulePreference";

/** Where "Edit & resubmit" goes: the same enrollment form, filled with that submission's answers. */
export function resubmitPath(form: Pick<ApiEnrollmentForm, "id" | "childId">): string {
  const params = new URLSearchParams();
  if (form.childId) params.set("childId", form.childId);
  params.set("formId", form.id);
  return `/parent/enrollment?${params}`;
}

export function parseAnswers(formDataJson: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(formDataJson);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Saved days and times, moved to the parent's current clock when it differs from the one they chose in. */
function savedSchedule(answers: Record<string, unknown>, viewerZone: string) {
  const { daysPerWeek, days, dayTimes } = readSchedulePreference(answers);
  const savedZone = typeof answers.timeZoneId === "string" && answers.timeZoneId ? answers.timeZoneId : "Asia/Kolkata";
  if (zoneOffsetMinutes(savedZone) === zoneOffsetMinutes(viewerZone)) return { daysPerWeek, preferredDays: days, dayTimes };

  const moved: Record<string, string> = {};
  for (const day of days) {
    const slots = splitSlots(dayTimes[day]).map((time) => weeklySlotIn(day, time, savedZone, viewerZone));
    const first = slots[0];
    if (first && slots.every((s) => s?.day === first.day)) moved[first.day] = slots.map((s) => s!.time).join(",");
  }
  const movedDays = SCHEDULE_DAYS.filter((d) => d in moved);
  // A time that no longer fits one local day has to be picked again rather than shown wrong.
  return movedDays.length === days.length
    ? { daysPerWeek, preferredDays: [...movedDays], dayTimes: moved }
    : { daysPerWeek, preferredDays: days, dayTimes: {} };
}

/** `blank` filled with a submission's answers. Consent is always asked for again. */
export function fillFromAnswers<T extends object>(blank: T, answers: Record<string, unknown>, viewerZone: string): T {
  const texts = Object.fromEntries(
    Object.entries(blank).flatMap(([key, value]) => (typeof value === "string" && typeof answers[key] === "string" && answers[key] ? [[key, answers[key]]] : []))
  );
  return { ...blank, ...texts, ...savedSchedule(answers, viewerZone), consent: false };
}
