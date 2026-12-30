import { apiFetch, downloadFile } from "@/lib/api";

export type DocumentStatus = "Pending" | "Verified" | "Rejected";

export interface DocumentRequirement {
  id: string;
  name: string;
  description: string | null;
  isMandatory: boolean;
  isActive: boolean;
  isStudentPhoto: boolean;
  sortOrder: number;
}

export type SaveDocumentRequirement = Omit<DocumentRequirement, "id">;

export interface StudentDocument {
  id: string;
  fileName: string;
  sizeBytes: number;
  status: DocumentStatus;
  rejectionReason: string | null;
  uploadedAtUtc: string;
}

export interface ChecklistItem {
  requirementId: string;
  name: string;
  description: string | null;
  isMandatory: boolean;
  document: StudentDocument | null;
}

export interface StudentRecord {
  childId: string;
  studentName: string;
  admissionNumber: string | null;
  items: ChecklistItem[];
}

export interface StudentRecordSummary {
  childId: string;
  studentName: string;
  age: number | null;
  grade: string | null;
  parentName: string;
  parentPhone: string | null;
  /** What the student is learning now, or learnt last; several are joined with commas. */
  courses: string | null;
  teachers: string | null;
  /** "Group", "Personal", or both. */
  batchType: string | null;
  batches: string | null;
  admittedAtUtc: string;
  admissionNumber: string | null;
  pending: number;
  missing: number;
}

export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
export const DOCUMENT_ACCEPT = ".pdf,.jpg,.jpeg,.png";

/** A message when the file would be refused by the server, otherwise null. */
export function documentProblem(file: File): string | null {
  if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) return "Only PDF, JPG or PNG files can be uploaded.";
  if (file.size > MAX_DOCUMENT_BYTES) return "The file is larger than 5 MB. Please upload a smaller scan or photo.";
  return null;
}

function fileForm(file: File): FormData {
  const form = new FormData();
  form.set("file", file);
  return form;
}

const STAFF = "/api/student-records";
const PARENT = "/api/parent-portal/student-records";

export const listRequirements = () => apiFetch<DocumentRequirement[]>(`${STAFF}/requirements`);

export const saveRequirement = (id: string | null, body: SaveDocumentRequirement) =>
  apiFetch<DocumentRequirement>(id ? `${STAFF}/requirements/${id}` : `${STAFF}/requirements`, {
    method: id ? "PUT" : "POST",
    body: JSON.stringify(body),
  });

export const deleteRequirement = (id: string) => apiFetch<void>(`${STAFF}/requirements/${id}`, { method: "DELETE" });

export const listStudentRecords = () => apiFetch<StudentRecordSummary[]>(`${STAFF}/students`);
export const getStudentRecord = (childId: string) => apiFetch<StudentRecord>(`${STAFF}/students/${childId}`);

export const uploadStudentDocument = (childId: string, requirementId: string, file: File) =>
  apiFetch<StudentRecord>(`${STAFF}/students/${childId}/documents/${requirementId}`, { method: "POST", body: fileForm(file) });

export const reviewStudentDocument = (documentId: string, approve: boolean, reason?: string) =>
  apiFetch<StudentRecord>(`${STAFF}/documents/${documentId}/review`, {
    method: "POST",
    body: JSON.stringify({ approve, reason }),
  });

export const downloadStudentDocument = (documentId: string, fileName: string) =>
  downloadFile(`${STAFF}/documents/${documentId}/download`, fileName);

export const assignAdmissionNumber = (childId: string) =>
  apiFetch<{ admissionNumber: string }>(`${STAFF}/students/${childId}/admission-number`, { method: "POST" });

export const backfillAdmissionNumbers = () =>
  apiFetch<{ assigned: number }>(`${STAFF}/admission-numbers/backfill`, { method: "POST" });

export const downloadIdCard = (childId: string, admissionNumber: string) =>
  downloadFile(`${STAFF}/students/${childId}/id-card`, `id-card-${admissionNumber}.pdf`);

export const listMyStudentRecords = () => apiFetch<StudentRecord[]>(PARENT);

export const uploadMyDocument = (childId: string, requirementId: string, file: File) =>
  apiFetch<StudentRecord>(`${PARENT}/${childId}/documents/${requirementId}`, { method: "POST", body: fileForm(file) });

export const downloadMyDocument = (documentId: string, fileName: string) =>
  downloadFile(`${PARENT}/documents/${documentId}/download`, fileName);

export const downloadMyIdCard = (childId: string, admissionNumber: string) =>
  downloadFile(`${PARENT}/${childId}/id-card`, `id-card-${admissionNumber}.pdf`);
