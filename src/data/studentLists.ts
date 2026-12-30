import type { Alumnus } from "@/api/alumni";
import type { StudentRecord, StudentRecordSummary } from "@/api/studentRecords";
import { BATCHES } from "@/data/batches";
import { CHILDREN } from "@/data/children";
import { COURSES } from "@/data/courses";
import { getParentById, getTeacherById } from "@/data/users";

/* Sample rows for demo mode only; with the API on, screens never show these. */

export const DEMO_STUDENT_RECORDS: StudentRecordSummary[] = CHILDREN.map((child, i) => {
  const course = COURSES.find((c) => c.id === child.courseId);
  const batch = BATCHES.find((b) => b.id === child.batchId);
  const parent = getParentById(child.parentId);
  return {
    childId: child.id,
    studentName: child.name,
    age: child.age,
    grade: child.grade,
    parentName: parent?.name ?? "—",
    parentPhone: parent?.phone ?? null,
    courses: course?.name ?? null,
    teachers: (batch && getTeacherById(batch.teacherId)?.name) ?? null,
    batchType: course ? (course.type === "group" ? "Group" : "Personal") : null,
    batches: batch?.name ?? null,
    admittedAtUtc: new Date(Date.UTC(2026, 11 - (i % 9), 3 + ((i * 5) % 22), 6)).toISOString(),
    admissionNumber: `ACE-2026-${String(i + 1).padStart(4, "0")}`,
    pending: i % 4 === 1 ? 1 : 0,
    missing: i % 5 === 2 ? 1 : 0,
  };
});

export function demoStudentRecord(childId: string): StudentRecord {
  const row = DEMO_STUDENT_RECORDS.find((r) => r.childId === childId);
  const item = (id: string, name: string, file: string | null) => ({
    requirementId: id,
    name,
    description: null,
    isMandatory: true,
    document: file ? { id, fileName: file, sizeBytes: 240000, status: "Verified" as const, rejectionReason: null, uploadedAtUtc: "2026-12-01T06:00:00Z" } : null,
  });
  return {
    childId,
    studentName: row?.studentName ?? "",
    admissionNumber: row?.admissionNumber ?? null,
    items: [item("birth", "Birth certificate", "birth-certificate.pdf"), item("photo", "Student photo", "photo.jpg"), item("id", "Parent ID proof", null)],
  };
}

export const DEMO_ALUMNI: Alumnus[] = (
  [
    ["Riya Sharma", 11, "Neha Sharma", "+91 98200 11223", "Phonics", "PassedOut", "2026-11-28", null],
    ["Kabir Mehta", 12, "Rohit Mehta", "+91 98330 44556", "Grammar", "PassedOut", "2026-10-30", null],
    ["Anaya Iyer", 9, "Lakshmi Iyer", "+91 99400 77881", "Public Speaking", "Left", "2026-10-12", "Moved to another city"],
    ["Vihaan Desai", 13, "Kiran Desai", "+91 98190 66224", "Creative Writing", "PassedOut", "2026-09-26", null],
  ] as const
).map(([childName, age, parentName, parentPhone, lastCourses, status, leftOn, notes], i) => ({
  id: `al-${i}`,
  childId: `al-c-${i}`,
  childName,
  age,
  parentName,
  parentEmail: null,
  parentPhone,
  status,
  leftOn,
  notes,
  lastCourses,
  lastBatches: null,
  warnings: [],
}));

/** The enrollment list's sample rows, with the batch type the family chose. */
export const DEMO_ENROLLMENTS = CHILDREN.map((child) => ({
  ...child,
  batchType: COURSES.find((c) => c.id === child.courseId)?.type === "group" ? ("group" as const) : ("individual" as const),
}));
