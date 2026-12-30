import { apiFetch, downloadFile } from "@/lib/api";

const pad = (m: number) => String(m).padStart(2, "0");

/** Month-wise Excel of paid, enrolled children: Age, Name, Email, Contact, City. */
export function downloadEnrolledStudentsXlsx(year: number, month: number) {
  return downloadFile(`/api/reports/enrolled-students/${year}/${month}/xlsx`, `enrolled-students-${year}-${pad(month)}.xlsx`);
}

/** Teacher-wise demo counts (Summary + Details) for a month. */
export function downloadTeacherDemosXlsx(year: number, month: number) {
  return downloadFile(`/api/reports/teacher-demos/${year}/${month}/xlsx`, `teacher-demos-${year}-${pad(month)}.xlsx`);
}

export interface ApiMyPayoutLine {
  id: string;
  date: string | null;
  className: string;
  label: string;
  kind: "Earning" | "Addition" | "Deduction" | "NotPaid";
  amount: number;
  originalAmount: number | null;
  reason: string;
}

export interface ApiMyPayoutChange {
  description: string;
  reason: string;
  amountBefore: number;
  amountAfter: number;
  changedAtUtc: string;
}

export interface ApiMyPayoutBreakdown {
  periodYear: number;
  periodMonth: number;
  status: string | null;
  totalSessions: number;
  payableSessions: number;
  unpaidSessions: number;
  classEarnings: number;
  totalAdditions: number;
  totalDeductions: number;
  finalAmount: number;
  lines: ApiMyPayoutLine[];
  changes: ApiMyPayoutChange[];
}

export function getMyPayoutBreakdown(year: number, month: number): Promise<ApiMyPayoutBreakdown> {
  return apiFetch<ApiMyPayoutBreakdown>(`/api/payouts/mine/breakdown?year=${year}&month=${month}`);
}
