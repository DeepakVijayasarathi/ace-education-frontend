// How the teacher says a class went (client request 26 Oct 2026). Picked on the mandatory End
// Class form or later from "Feedback pending"; shown to the admin team on Payout Approvals and
// never sent to parents. Values match the backend's TeacherClassStatus enum names.

export type TeacherClassStatus =
  | "CompletedFully"
  | "EndedEarly"
  | "StudentJoinedLate"
  | "StudentLeftEarly"
  | "StudentAbsent"
  | "TeacherNetworkIssue"
  | "StudentNetworkIssue"
  | "Other";

export const TEACHER_CLASS_STATUS_OPTIONS: { value: TeacherClassStatus; label: string }[] = [
  { value: "CompletedFully", label: "Completed fully" },
  { value: "EndedEarly", label: "Ended early" },
  { value: "StudentJoinedLate", label: "Student joined late" },
  { value: "StudentLeftEarly", label: "Student left early" },
  { value: "StudentAbsent", label: "Student absent" },
  { value: "TeacherNetworkIssue", label: "Network problem (my side)" },
  { value: "StudentNetworkIssue", label: "Network problem (student's side)" },
  { value: "Other", label: "Other" },
];

/** Label for the admin team's screens (teacher's own "my side" wording reads oddly there). */
export function teacherClassStatusLabel(value: TeacherClassStatus | null | undefined): string | null {
  if (!value) return null;
  if (value === "TeacherNetworkIssue") return "Network problem (teacher's side)";
  return TEACHER_CLASS_STATUS_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

/** True when the form is complete: a status, plus a note unless the class was completed fully. */
export function isTeacherFeedbackComplete(status: TeacherClassStatus | "", note: string): boolean {
  if (!status) return false;
  return status === "CompletedFully" || note.trim().length >= 3;
}
