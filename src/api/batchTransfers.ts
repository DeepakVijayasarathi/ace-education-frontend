import { apiFetch } from "@/lib/api";

export interface BatchTransfer {
  id: string;
  childId: string;
  childName: string;
  fromBatchId: string;
  fromBatchName: string;
  toBatchId: string;
  toBatchName: string;
  reason: string;
  transferredBy: string | null;
  transferredAtUtc: string;
  /** Only filled in on the response to a transfer. */
  warnings: string[];
}

export const listBatchTransfers = () => apiFetch<BatchTransfer[]>("/api/batch-transfers");

export const transferStudent = (input: {
  childId: string;
  fromBatchId: string;
  toBatchId: string;
  reason: string;
  cancelSourceSessionsIfEmpty: boolean;
}) => apiFetch<BatchTransfer>("/api/batch-transfers", { method: "POST", body: JSON.stringify(input) });
