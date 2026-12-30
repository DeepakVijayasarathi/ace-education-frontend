import { apiFetch } from "@/lib/api";

export type AttendanceMarkStatus = "Present" | "Absent" | "HalfDay" | "Leave";

export const ATTENDANCE_OPTIONS: { value: AttendanceMarkStatus; label: string }[] = [
  { value: "Present", label: "Present" },
  { value: "Absent", label: "Absent" },
  { value: "HalfDay", label: "Half day" },
  { value: "Leave", label: "Leave" },
];

export interface StaffDayRow {
  userId: string;
  name: string;
  role: string;
  status: AttendanceMarkStatus | null;
  note: string | null;
}

export interface StaffSummaryRow {
  userId: string;
  name: string;
  role: string;
  present: number;
  absent: number;
  halfDay: number;
  leave: number;
}

export interface MyAttendanceDay {
  date: string;
  status: AttendanceMarkStatus;
  note: string | null;
}

/** "YYYY-MM" to the query the API takes. */
const monthQuery = (month: string) => {
  const [year, m] = month.split("-").map(Number);
  return `year=${year}&month=${m}`;
};

export const getStaffDay = (date: string) => apiFetch<StaffDayRow[]>(`/api/staff-attendance/day?date=${date}`);
export const saveStaffDay = (date: string, marks: { userId: string; status: AttendanceMarkStatus; note?: string }[]) =>
  apiFetch<void>("/api/staff-attendance/day", { method: "PUT", body: JSON.stringify({ date, marks }) });
export const getStaffSummary = (month: string) => apiFetch<StaffSummaryRow[]>(`/api/staff-attendance/summary?${monthQuery(month)}`);
export const getMyAttendance = (month: string) => apiFetch<MyAttendanceDay[]>(`/api/staff-attendance/mine?${monthQuery(month)}`);

/** Today on this device's calendar as "YYYY-MM-DD". */
export function localToday(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}
