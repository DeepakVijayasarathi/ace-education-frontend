import { apiFetch } from "@/lib/api";

export interface Renewal {
  childId: string;
  childName: string;
  parentName: string;
  email: string;
  phone: string | null;
  kind: "Plan" | "Classes";
  detail: string;
  lastRemindedAtUtc: string | null;
}

export interface RenewalBoard {
  due: Renewal[];
  upcomingBatches: { name: string; course: string; startDate: string; seatsLeft: number }[];
}

export const getRenewals = () => apiFetch<RenewalBoard>("/api/renewals");
export const remindRenewal = (childId: string, kind: Renewal["kind"]) =>
  apiFetch<void>(`/api/renewals/${childId}/${kind}/remind`, { method: "POST" });
