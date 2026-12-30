import { apiFetch, downloadFile } from "@/lib/api";
import type { ApiClassSession } from "@/api/sessions";

/** India time; day 0 = Sunday. */
export interface WorkingHour {
  day: number;
  from: string;
  to: string;
}

export interface TeacherDetailSummary {
  id: string;
  teacherProfileId: string | null;
  fullName: string;
  workingHours: WorkingHour[];
}

export interface TeacherPersonalDetail extends TeacherDetailSummary {
  phone: string;
  guardianName: string | null;
  city: string;
  postalAddress: string;
  aadhaarNumber: string | null;
  aadhaarFileName: string;
  submittedAtUtc: string;
}

const BASE = "/api/teacher-details";

export const listTeacherDetails = () => apiFetch<TeacherDetailSummary[]>(BASE);
/** Admin only. */
export const getTeacherPersonal = (id: string) => apiFetch<TeacherPersonalDetail>(`${BASE}/${id}`);
export const downloadAadhaarCard = (id: string, fileName: string) => downloadFile(`${BASE}/${id}/aadhaar-card`, fileName);
export const updateTeacherDetail = (id: string, input: { teacherProfileId: string | null; workingHours: WorkingHour[] }) =>
  apiFetch<void>(`${BASE}/${id}`, { method: "PUT", body: JSON.stringify(input) });
export const deleteTeacherDetail = (id: string) => apiFetch<void>(`${BASE}/${id}`, { method: "DELETE" });
export const getTeacherFormToken = () => apiFetch<{ token: string }>(`${BASE}/form-link`);
export const newTeacherFormToken = () => apiFetch<{ token: string }>(`${BASE}/form-link`, { method: "POST" });

export const checkTeacherForm = (token: string) => apiFetch<void>(`${BASE}/form/${encodeURIComponent(token)}`);
export function submitTeacherForm(token: string, fields: Record<string, string>, workingHours: WorkingHour[], aadhaarCard: File): Promise<void> {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  form.set("workingHours", JSON.stringify(workingHours));
  form.set("consent", "true");
  form.set("aadhaarCard", aadhaarCard);
  return apiFetch<void>(`${BASE}/form/${encodeURIComponent(token)}`, { method: "POST", body: form });
}

export const listTeacherSessions = (teacherProfileId: string, fromUtc: string, toUtc: string) =>
  apiFetch<ApiClassSession[]>(`/api/sessions?teacherProfileId=${teacherProfileId}&fromUtc=${encodeURIComponent(fromUtc)}&toUtc=${encodeURIComponent(toUtc)}`);
