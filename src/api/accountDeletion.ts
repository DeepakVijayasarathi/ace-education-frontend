import { apiFetch } from "@/lib/api";

export type DeletionStatus = "Pending" | "Cancelled" | "Rejected" | "Completed";

export interface MyDeletionRequest {
  status: DeletionStatus;
  requestedAtUtc: string;
  decidedAtUtc: string | null;
  adminNote: string | null;
}

export interface DeletionRequest extends MyDeletionRequest {
  id: string;
  contact: string;
  fromWeb: boolean;
  reason: string | null;
  /** Null when no parent or teacher account is behind the request. */
  accountName: string | null;
  accountRole: "Student" | "Teacher" | null;
}

export interface DeletionPreview {
  targetName: string;
  items: { table: string; label: string; count: number }[];
}

const BASE = "/api/account-deletion";

export const getMyDeletionRequest = () => apiFetch<MyDeletionRequest | undefined>(`${BASE}/me`);
export const requestMyDeletion = (pin: string, reason?: string) =>
  apiFetch<MyDeletionRequest>(`${BASE}/me`, { method: "POST", body: JSON.stringify({ pin, reason }) });
export const cancelMyDeletion = () => apiFetch<void>(`${BASE}/me`, { method: "DELETE" });

export const requestDeletionFromWeb = (identifier: string, reason?: string) =>
  apiFetch<void>(`${BASE}/public`, { method: "POST", body: JSON.stringify({ identifier, reason }) });

export const listDeletionRequests = () => apiFetch<DeletionRequest[]>(BASE);
export const previewDeletion = (id: string) => apiFetch<DeletionPreview>(`${BASE}/${id}/preview`);
export const approveDeletion = (id: string) => apiFetch<void>(`${BASE}/${id}/approve`, { method: "POST" });
export const rejectDeletion = (id: string, note: string) =>
  apiFetch<void>(`${BASE}/${id}/reject`, { method: "POST", body: JSON.stringify({ note }) });
