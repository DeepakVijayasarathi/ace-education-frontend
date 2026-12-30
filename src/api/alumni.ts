import { apiFetch, downloadFile } from "@/lib/api";

export type AlumniStatus = "PassedOut" | "Left";

export interface Alumnus {
  id: string;
  childId: string;
  childName: string;
  age: number | null;
  parentName: string;
  parentEmail: string | null;
  parentPhone: string | null;
  status: AlumniStatus;
  leftOn: string;
  notes: string | null;
  lastCourses: string | null;
  lastBatches: string | null;
  /** Only filled in on the response to marking a child. */
  warnings: string[];
}

export const listAlumni = () => apiFetch<Alumnus[]>("/api/alumni");

export const markAlumni = (input: { childId: string; status: AlumniStatus; leftOn: string; notes: string; stopBilling: boolean }) =>
  apiFetch<Alumnus>("/api/alumni", { method: "POST", body: JSON.stringify(input) });

export const restoreAlumni = (childId: string) => apiFetch<void>(`/api/alumni/${childId}`, { method: "DELETE" });

export async function exportAlumni(search: string, status: AlumniStatus | ""): Promise<void> {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (status) params.set("status", status);
  await downloadFile(`/api/alumni/export?${params}`, "alumni.csv");
}
