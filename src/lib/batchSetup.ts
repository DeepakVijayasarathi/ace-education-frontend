/** The choices on the New Batch form, as the academy asked for them (2026-12-27). */

/** Whose batch it is. */
export const BATCH_OWNERS = ["Bhavikaa", "Vinita"];

export const DAY_SETS: { id: string; label: string; short: string; days: number[] }[] = [
  { id: "mwf", label: "Monday, Wednesday, Friday", short: "Mon Wed Fri", days: [1, 3, 5] },
  { id: "tts", label: "Tuesday, Thursday, Saturday", short: "Tue Thu Sat", days: [2, 4, 6] },
  { id: "mtw", label: "Monday, Tuesday, Wednesday", short: "Mon Tue Wed", days: [1, 2, 3] },
  { id: "tfs", label: "Thursday, Friday, Saturday", short: "Thu Fri Sat", days: [4, 5, 6] },
];

/** The second instalment is usually collected after this many classes. */
export const USUAL_INSTALMENT_AFTER = 12;

/** "17:30" as "5:30 PM". */
export function clockLabel(time: string): string {
  const [h, m] = time.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return "";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** "Senior Phonics, Mon Wed Fri, 5:00 PM (Vinita)". */
export function suggestBatchName(course: string, daySetId: string, time: string, owner: string): string {
  if (!course) return "";
  const parts = [course, DAY_SETS.find((d) => d.id === daySetId)?.short, time && clockLabel(time)].filter(Boolean).join(", ");
  return (owner ? `${parts} (${owner})` : parts).slice(0, 150);
}

/** "9 of 12" in words the office uses. */
export function instalmentStage(completed: number, dueAfter: number): string {
  const left = dueAfter - completed;
  if (left <= 0) return "Collect now";
  return left === 1 ? "Due after the next class" : `Due in ${left} classes`;
}
