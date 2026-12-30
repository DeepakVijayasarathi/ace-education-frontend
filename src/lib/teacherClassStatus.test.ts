import { describe, expect, it } from "vitest";
import { isTeacherFeedbackComplete, teacherClassStatusLabel } from "./teacherClassStatus";

describe("teacher class feedback (End Class form)", () => {
  it("needs a status before the class can be ended", () => {
    expect(isTeacherFeedbackComplete("", "")).toBe(false);
  });

  it("needs no note when the class was completed fully", () => {
    expect(isTeacherFeedbackComplete("CompletedFully", "")).toBe(true);
  });

  it("needs a note for the admin team for anything else", () => {
    expect(isTeacherFeedbackComplete("StudentLeftEarly", "")).toBe(false);
    expect(isTeacherFeedbackComplete("StudentLeftEarly", "  ")).toBe(false);
    expect(isTeacherFeedbackComplete("StudentLeftEarly", "Left at 5:50 for a doctor visit")).toBe(true);
  });

  it("labels the teacher's own network problem for the admin team's screens", () => {
    expect(teacherClassStatusLabel("TeacherNetworkIssue")).toBe("Network problem (teacher's side)");
    expect(teacherClassStatusLabel(null)).toBeNull();
  });
});
