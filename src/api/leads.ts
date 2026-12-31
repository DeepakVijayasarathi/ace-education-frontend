import { apiFetch } from "@/lib/api";
import type { ApiConversionStatus } from "./demoBookings";

export type LeadStatus = "New" | "Contacted" | "DemoBooked" | "Enrolled" | "Lost";
export type LeadTier = "hot" | "warm" | "cold";

export interface Lead {
  id: string;
  createdAtUtc: string;
  /** Send it back unchanged with an update, so the server can refuse one made from an old copy. */
  updatedAtUtc: string;
  name: string;
  phone: string | null;
  email: string | null;
  childName: string | null;
  childAge: string | null;
  city: string | null;
  country: string | null;
  message: string | null;
  interest: string | null;
  source: string;
  campaign: string | null;
  ad: string | null;
  landingPage: string | null;
  page: string | null;
  referrer: string | null;
  score: number;
  tier: LeadTier;
  reasons: string[];
  status: LeadStatus;
  followUpOn: string | null;
  notes: string | null;
  groups: string[];
  demoBookingId: string | null;
  demoAtUtc: string | null;
  /** Where the booked demo is in the admission funnel; null when no demo is booked. */
  demoStage: ApiConversionStatus | null;
}

export interface PublicLead {
  name: string;
  phone?: string;
  email?: string;
  childAge?: string;
  city?: string;
  country?: string;
  message?: string;
  interest?: string;
  page?: string;
  landingPage?: string;
  referrer?: string;
  medium?: string;
  campaign?: string;
  website?: string;
  referralCode?: string;
}

export interface ManualLead {
  name: string;
  phone: string;
  childName?: string;
  childAge?: string;
  interest?: string;
  country?: string;
  message?: string;
  wantsCall: boolean;
  followUpOn: string | null;
  groups?: string[];
}

export interface LeadIntegrations {
  meta: boolean;
  google: boolean;
  alerts: boolean;
}

/** Public website form. `keepalive` lets it finish while the visitor moves on to WhatsApp. */
export interface Referral {
  leadId: string;
  createdAtUtc: string;
  name: string;
  referrerName: string | null;
  status: "Waiting" | "Earned" | "Paid" | "NotJoined";
  cashback: number | null;
}

export const listReferrals = () => apiFetch<Referral[]>("/api/referrals");
export const payReferral = (leadId: string, amount: number) =>
  apiFetch<void>(`/api/referrals/${leadId}/paid`, { method: "POST", body: JSON.stringify({ amount }) });
export const getMyReferrals = () =>
  apiFetch<{ code: string; cashbackPerJoin: number; referrals: Referral[] }>("/api/parent-portal/referrals");

export function submitPublicLead(lead: PublicLead): Promise<void> {
  return apiFetch<void>("/api/public/leads", { method: "POST", body: JSON.stringify(lead), keepalive: true });
}

export const listLeads = () => apiFetch<Lead[]>("/api/leads");

export const getLead = (id: string) => apiFetch<Lead>(`/api/leads/${id}`);

export const addWhatsAppLead = (lead: ManualLead) =>
  apiFetch<Lead>("/api/leads/whatsapp", { method: "POST", body: JSON.stringify(lead) });

export const updateLead = (id: string, change: { status: LeadStatus; followUpOn: string | null; notes: string | null; groups?: string[]; updatedAtUtc?: string }) =>
  apiFetch<Lead>(`/api/leads/${id}`, { method: "PUT", body: JSON.stringify(change) });

/** Puts many leads in one group, or takes them out. `full` counts leads with no room for another group. */
export const assignLeadGroup = (leadIds: string[], group: string, remove = false) =>
  apiFetch<{ changed: number; full: number }>("/api/leads/groups", { method: "POST", body: JSON.stringify({ leadIds, group, remove }) });

/** Writes to the parent from the academy's WhatsApp number; returns the lead with the message in its chat. */
export const sendLeadWhatsApp = (id: string, text: string) =>
  apiFetch<Lead>(`/api/leads/${id}/whatsapp-message`, { method: "POST", body: JSON.stringify({ text }) });

export interface BookLeadDemo {
  childName: string;
  childAge?: number;
  departmentId?: string;
  /** Left out to let the server choose a free teacher. */
  teacherProfileId?: string;
  startAtUtc: string;
}

export const bookLeadDemo = (id: string, demo: BookLeadDemo) =>
  apiFetch<Lead>(`/api/leads/${id}/demo`, { method: "POST", body: JSON.stringify(demo) });

export const deleteLead = (id: string) => apiFetch<void>(`/api/leads/${id}`, { method: "DELETE" });

/** Returns how many were deleted. */
export const deleteLeads = (leadIds: string[]) => apiFetch<number>("/api/leads/delete", { method: "POST", body: JSON.stringify({ leadIds }) });

export const getLeadIntegrations = () => apiFetch<LeadIntegrations>("/api/leads/integrations");

export const syncLeadsToSheet = () => apiFetch<{ count: number }>("/api/leads/google-sync", { method: "POST" });
