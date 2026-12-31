import { apiFetch } from "@/lib/api";
import type { LeadStatus } from "@/api/leads";

export type CampaignTrigger = "Once" | "NewLead" | "FeeDue" | "ClassReminder" | "DemoReminder";
export type CampaignAudience = "ActiveParents" | "Batch" | "Leads";
export type CampaignStatus = "Scheduled" | "Sending" | "Completed" | "Cancelled" | "Active" | "Paused";
export type CampaignMessageStatus = "Pending" | "Sending" | "Sent" | "Delivered" | "Read" | "Failed" | "Skipped";

export interface WhatsAppCampaign {
  id: string;
  name: string;
  trigger: CampaignTrigger;
  status: CampaignStatus;
  templateName: string;
  templateBody: string;
  variables: Record<string, string>;
  audience: CampaignAudience | null;
  batchName: string | null;
  leadStatus: LeadStatus | null;
  leadGroup: string | null;
  offset: number;
  scheduledAtUtc: string | null;
  /** A tap on Yes starts the short details form. */
  asksDetails: boolean;
  createdAtUtc: string;
  lastError: string | null;
  total: number;
  waiting: number;
  sent: number;
  delivered: number;
  read: number;
  failed: number;
  skipped: number;
  interested: number;
  /** People blocked by Meta's per-person limit who can still get their one retry, and when. */
  retryable: number;
  retryFromUtc: string | null;
  autoRetry: boolean;
}

export interface CampaignOverview {
  canSend: boolean;
  hasReceipts: boolean;
  optedOut: number;
  campaigns: WhatsAppCampaign[];
}

export interface WhatsAppTemplate {
  name: string;
  language: string;
  category: string;
  /** Meta's word: APPROVED, PENDING, REJECTED, PAUSED… */
  status: string;
  rejectedReason: string | null;
  body: string;
  variables: string[];
  /** Empty when any button is not a plain reply. */
  quickReplies: string[];
  /** Why a campaign cannot use it; null when it can. */
  problem: string | null;
}

export interface NewTemplate {
  name: string;
  language: "en" | "hi";
  category: "UTILITY" | "MARKETING";
  body: string;
  /** One sample per blank, for Meta's review. */
  examples: string[];
  footer?: string;
  quickReplies: string[];
}

export interface CampaignMessage {
  id: string;
  name: string;
  phone: string;
  status: CampaignMessageStatus;
  error: string | null;
  sentAtUtc: string | null;
  interested: boolean;
  /**
   * Whatever the lead has told us so far, label to value (e.g. "Child", "Age", "Interest"), when this was a
   * Leads-audience send and they are a lead. Not fixed to any one template's questions. Null otherwise.
   */
  responseAnswers: Record<string, string> | null;
}

export interface WhatsAppLogMessage {
  id: string;
  campaignName: string;
  trigger: CampaignTrigger;
  name: string;
  phone: string;
  status: CampaignMessageStatus;
  error: string | null;
  sentAtUtc: string | null;
  createdAtUtc: string;
  interested: boolean;
}

export interface AudienceCount {
  willReceive: number;
  noValidPhone: number;
  optedOut: number;
  sameNumber: number;
  /** The most one campaign may reach at once, from Settings → Integrations → WhatsApp. */
  maxBatchRecipients: number;
}

/** One batch's consent proof, for the Compliance screen. */
export interface ComplianceLogEntry {
  id: string;
  campaignId: string;
  campaignName: string;
  trigger: CampaignTrigger;
  audience: string;
  audienceSize: number;
  templateName: string;
  templateCategory: string;
  consentConfirmed: boolean;
  createdByName: string | null;
  createdAtUtc: string;
}

export interface AudienceChoice {
  audience: CampaignAudience;
  batchId?: string;
  leadStatus?: LeadStatus;
  leadGroup?: string;
}

export interface CreateCampaign {
  name: string;
  trigger: CampaignTrigger;
  templateName: string;
  templateLanguage: string;
  variables: Record<string, string>;
  audience?: CampaignAudience;
  batchId?: string;
  leadStatus?: LeadStatus;
  leadGroup?: string;
  offset: number;
  asksDetails: boolean;
  /** People blocked by Meta's per-person limit get one more try after 24 hours. */
  autoRetry: boolean;
  /** Left out to send now. */
  scheduledAtUtc?: string;
  consentConfirmed: boolean;
}

const BASE = "/api/whatsapp/campaigns";

export const getCampaigns = () => apiFetch<CampaignOverview>(BASE);
export const getTemplates = () => apiFetch<WhatsAppTemplate[]>(`${BASE}/templates`);
export const submitTemplate = (request: NewTemplate) =>
  apiFetch<void>(`${BASE}/templates`, { method: "POST", body: JSON.stringify(request) });
export const getLeadGroups = () => apiFetch<{ name: string; leads: number }[]>(`${BASE}/lead-groups`);
export const getCampaignMessages = (id: string) => apiFetch<CampaignMessage[]>(`${BASE}/${id}/messages`);
export const getWhatsAppLog = () => apiFetch<WhatsAppLogMessage[]>(`${BASE}/log`);
export const getComplianceLog = () => apiFetch<ComplianceLogEntry[]>(`${BASE}/compliance-log`);

export function countAudience({ audience, batchId, leadStatus, leadGroup }: AudienceChoice) {
  const query = new URLSearchParams({ audience });
  if (batchId) query.set("batchId", batchId);
  if (leadStatus) query.set("leadStatus", leadStatus);
  if (leadGroup) query.set("leadGroup", leadGroup);
  return apiFetch<AudienceCount>(`${BASE}/audience?${query}`);
}

export const createCampaign = (request: CreateCampaign) =>
  apiFetch<string>(BASE, { method: "POST", body: JSON.stringify(request) });

/** Whether people blocked by Meta's per-person limit get one more try, 24 hours after the first. */
export const setCampaignAutoRetry = (id: string, on: boolean) =>
  apiFetch<void>(`${BASE}/${id}/auto-retry`, { method: "PUT", body: JSON.stringify({ on }) });

/** Sending makes a waiting campaign try again now. */
export const setCampaignStatus = (id: string, status: "Active" | "Paused" | "Cancelled" | "Sending") =>
  apiFetch<void>(`${BASE}/${id}/status`, { method: "PUT", body: JSON.stringify({ status }) });

export const deleteCampaign = (id: string) => apiFetch<void>(`${BASE}/${id}`, { method: "DELETE" });
