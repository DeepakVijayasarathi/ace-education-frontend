import { expect, it } from "vitest";
import { weekSlots, workingHoursProblem } from "./teacherSlots";
import { instalmentStage, suggestBatchName } from "./batchSetup";

const open = { isLeave: () => false, isHoliday: () => false };

it("marks taught hours full, other working hours free and the rest off, in India time", () => {
  // Monday 28 Dec 2026; 11:30 UTC is 5:00 PM in India.
  const rows = weekSlots(["2026-12-28", "2026-12-29"], [{ day: 1, from: "16:00", to: "18:00" }], [{ startUtc: "2026-12-28T11:30:00Z", endUtc: "2026-12-28T12:30:00Z", name: "Senior Phonics" }], open);
  expect(rows.map((r) => [r.hour, ...r.cells.map((c) => c.state)])).toEqual([[16, "free", "off"], [17, "full", "off"]]);
  expect(rows[1].cells[0].detail).toBe("Senior Phonics");
});

it("still shows a class outside the working hours, and one on a leave day", () => {
  const rows = weekSlots(["2026-12-28"], [{ day: 1, from: "10:00", to: "11:00" }], [{ startUtc: "2026-12-28T06:30:00Z", endUtc: "2026-12-28T07:30:00Z", name: "Maths" }], { ...open, isLeave: () => true });
  expect(rows.map((r) => r.cells[0].state)).toEqual(["leave", "leave", "full"]);
  expect(rows[rows.length - 1].hour).toBe(12);
});

it("has no rows when nothing is known", () => {
  expect(weekSlots(["2026-12-28"], [], [], open)).toEqual([]);
});

it("explains what is wrong with working hours", () => {
  expect(workingHoursProblem([])).toMatch(/at least one/);
  expect(workingHoursProblem([{ day: 1, from: "18:00", to: "10:00" }])).toMatch(/Monday/);
  expect(workingHoursProblem([{ day: 1, from: "10:00", to: "18:00" }])).toBeNull();
});

it("names a batch and its instalment stage", () => {
  expect(suggestBatchName("Senior Phonics", "mwf", "17:00", "Vinita")).toBe("Senior Phonics, Mon Wed Fri, 5:00 PM (Vinita)");
  expect([10, 11, 12].map((n) => instalmentStage(n, 12))).toEqual(["Due in 2 classes", "Due after the next class", "Collect now"]);
});
