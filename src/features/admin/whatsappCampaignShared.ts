import { CalendarClock, IndianRupee, Presentation, Send, UserPlus, type LucideIcon } from "lucide-react";
import type {
  AudienceChoice,
  AudienceCount,
  CampaignAudience,
  CampaignMessage,
  CampaignOverview,
  CampaignTrigger,
  ComplianceLogEntry,
  NewTemplate,
  WhatsAppCampaign,
  WhatsAppLogMessage,
  WhatsAppTemplate,
} from "@/api/whatsappCampaigns";
import type { LeadStatus } from "@/api/leads";
import type { ChatLine } from "./WhatsAppChat";

export interface TriggerInfo {
  title: string;
  hint: string;
  icon: LucideIcon;
  /** Colour set from index.css. */
  tone: number;
  /** Automations only: what the timing number means and its limits, matching the server's. */
  timing?: { before: string; after: string; min: number; max: number; start: number };
}

export const TRIGGERS: Record<CampaignTrigger, TriggerInfo> = {
  Once: { title: "Send to a group", hint: "One message to parents, a batch or leads. Now or later.", icon: Send, tone: 0 },
  NewLead: {
    title: "New enquiry", hint: "Welcomes each new lead, or follows up after some hours.", icon: UserPlus, tone: 5,
    timing: { before: "Send", after: "hours after the enquiry (0 = straight away)", min: 0, max: 720, start: 0 },
  },
  FeeDue: {
    title: "Fee reminder", hint: "Reminds parents before a fee or instalment is due.", icon: IndianRupee, tone: 4,
    timing: { before: "Send", after: "days before the due date, between 9 AM and 8 PM India time", min: 0, max: 30, start: 3 },
  },
  ClassReminder: {
    title: "Class reminder", hint: "Reminds parents before each batch class.", icon: CalendarClock, tone: 1,
    timing: { before: "Send", after: "hours before the class", min: 1, max: 48, start: 2 },
  },
  DemoReminder: {
    title: "Demo reminder", hint: "Reminds parents before their free demo class.", icon: Presentation, tone: 3,
    timing: { before: "Send", after: "hours before the demo", min: 1, max: 48, start: 2 },
  },
};

export const AUDIENCES: Record<CampaignAudience, string> = {
  ActiveParents: "All active parents",
  Batch: "One batch",
  Leads: "Leads",
};

export const LEAD_STATUSES: { value: LeadStatus; label: string }[] = [
  { value: "New", label: "New" },
  { value: "Contacted", label: "Contacted" },
  { value: "DemoBooked", label: "Demo booked" },
  { value: "Enrolled", label: "Enrolled" },
  { value: "Lost", label: "Lost" },
];

const TOKENS: Record<string, { label: string; sample: string }> = {
  parent_name: { label: "Parent name", sample: "Meera" },
  child_name: { label: "Child name", sample: "Kabir" },
  batch_name: { label: "Batch name", sample: "Phonics Morning" },
  amount: { label: "Amount due", sample: "₹4,000" },
  due_date: { label: "Due date", sample: "5 Jan 2027" },
  invoice_number: { label: "Invoice number", sample: "INV-1024" },
  class_date: { label: "Class date", sample: "Mon, 4 Jan" },
  class_time: { label: "Class time", sample: "4:30 PM" },
  demo_date: { label: "Demo date", sample: "Mon, 4 Jan" },
  demo_time: { label: "Demo time", sample: "4:30 PM" },
  demo_link: { label: "Demo link", sample: "https://example.com/demo" },
};

/** The details that can be filled in per person. Same list as TokensFor on the server. */
export function tokensFor(trigger: CampaignTrigger, audience: CampaignAudience) {
  const keys =
    trigger === "FeeDue" ? ["parent_name", "child_name", "amount", "due_date", "invoice_number"]
    : trigger === "ClassReminder" ? ["parent_name", "child_name", "batch_name", "class_date", "class_time"]
    : trigger === "DemoReminder" ? ["parent_name", "child_name", "demo_date", "demo_time", "demo_link"]
    : trigger === "Once" && audience === "Batch" ? ["parent_name", "child_name", "batch_name"]
    : ["parent_name"];
  return keys.map((key) => ({ key, ...TOKENS[key] }));
}

/** Tokens in the text that this kind of message cannot fill in. */
export function unknownTokens(text: string, trigger: CampaignTrigger, audience: CampaignAudience): string[] {
  const known = new Set(tokensFor(trigger, audience).map((t) => t.key));
  return [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).filter((token) => !known.has(token));
}

/** The message as one parent would see it, with sample details. Empty variables stay visible as {{1}}. */
export function previewText(body: string, variables: Record<string, string>): string {
  return body.replace(/\{\{\s*(\w+)\s*\}\}/g, (whole, key: string) => {
    const value = variables[key]?.trim();
    return value ? value.replace(/\{(\w+)\}/g, (token, name: string) => TOKENS[name]?.sample ?? token) : whole;
  });
}

/** What happens after a parent taps Yes. Same questions as WhatsAppBotService.Interest.cs on the server. */
export const INTEREST_CHAT: ChatLine[] = [
  { from: "ace", text: "Wonderful! 🌟 Just a few quick questions.\n\nWhat is your name?" },
  { from: "parent", text: "Meera Shah" },
  { from: "ace", text: "Thank you, Meera Shah! What is your child's name?" },
  { from: "parent", text: "Kabir" },
  { from: "ace", text: "How old is Kabir?" },
  { from: "parent", text: "6 years" },
  { from: "ace", text: "Which course are you interested in?", buttons: ["Choose a course"] },
  { from: "parent", text: "Phonics" },
  { from: "ace", text: "Which day suits you for a free demo class? All times are India time.", buttons: ["Choose a day"] },
  { from: "parent", text: "Mon, 4 Jan" },
  { from: "ace", text: "Which time suits you on Mon, 4 Jan?", buttons: ["Choose a time"] },
  { from: "parent", text: "4:30 PM" },
  {
    from: "ace",
    text: "Your free demo class is booked! 🎉\n\nKabir: Phonics\nMon, 4 Jan at 4:30 PM (India time)\n\nJoin here: https://example.com/demo",
    buttons: ["Change time", "Cancel demo", "Main menu"],
  },
];

const starter = (title: string, category: NewTemplate["category"], body: string, examples: string[], quickReplies: string[] = [], footer?: string) =>
  ({ title, template: { name: "", language: "en", category, body, examples, quickReplies, footer } satisfies NewTemplate });

const STOP = "Reply STOP to stop these messages";

/** The academy's own welcome (client's text, 2026-12-29). The bot's DefaultGreeting on the server lists the same programs. */
const WELCOME = `Hello {{1}}, thank you for your interest in ACE Education (I)! 🌟

We offer specialised online learning programs for children aged 3 to 12 years.

📚 *Our programs*
• *Phonics & Reading:* Junior Reader, Senior Reader
• *English Grammar:* Level 1 (Grades 1 & 2), Level 2 (Grades 3 & 4)
• *Creative Writing:* Level 1, Level 2
• *Mathematics:* Maths Tables Workshop, Mental Maths
• *Communication:* Public Speaking
• *General Knowledge:* GK Program
• *For parents:* Certified Phonics Workshop

✨ Expert educators
✨ Structured curriculum
✨ Interactive, skill-based online classes

Tap *I'm interested* and our academic counsellor will help you choose the right program for your child.`;

/** Ready-made messages to start a template from. */
export const STARTERS = [
  starter("Are you interested", "MARKETING", "Hello {{1}}! 🌟 New classes are starting at ACE Education (I) for children. Are you interested in a free demo class?", ["Meera"], ["Yes, tell me more", "Not now"], STOP),
  starter("Fee reminder", "UTILITY", "Dear {{1}}, the fee of {{2}} for ACE Education (I) is due on {{3}}. Thank you!", ["Meera", "₹4,000", "5 Jan 2027"]),
  starter("Class reminder", "UTILITY", "Hello {{1}}, {{2}} has a class on {{3}} at {{4}}. See you in class! 📚", ["Meera", "Kabir", "Mon, 4 Jan", "4:30 PM"]),
  starter("Demo reminder", "UTILITY", "Hello {{1}}, {{2}}'s demo class with ACE Education (I) is on {{3}} at {{4}} (India time). Join here: {{5}} See you there! 📚", ["Meera", "Kabir", "Mon, 4 Jan", "4:30 PM", "https://example.com/demo"]),
  starter("Welcome", "MARKETING", WELCOME, ["Meera"], ["I'm interested", "Not now"], STOP),
  starter("Holiday notice", "UTILITY", "Dear {{1}}, there are no classes on {{2}}. Classes continue as usual after that.", ["Meera", "1 January"]),
];

/** Meta only allows small letters, numbers and _ in a template name. */
export const templateName = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60);

export const blanksIn = (body: string) => [...new Set([...body.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]))];

/** Meta's rules in plain words; the server checks the same ones. */
export function templateProblem(t: NewTemplate): string | null {
  const blanks = blanksIn(t.body);
  return !t.name ? "Give it a name with English letters or numbers."
    : !t.body ? "Write the message."
    : t.body.startsWith("{{") || t.body.endsWith("}}") || t.body.replace(/ /g, "").includes("}}{{") ? "Put words before, between and after the blanks."
    : blanks.some((key, i) => key !== String(i + 1)) ? "Number the blanks in order: {{1}}, {{2}}, {{3}}."
    : t.examples.some((e) => !e) ? "Give an example for every blank."
    : new Set(t.quickReplies.map((b) => b.toLowerCase())).size !== t.quickReplies.length ? "Make each button different."
    : null;
}

export function audienceLabel(campaign: WhatsAppCampaign): string {
  if (campaign.trigger !== "Once") {
    const { offset } = campaign;
    const unit = campaign.trigger === "FeeDue" ? "day" : "hour";
    if (campaign.trigger === "NewLead" && offset === 0) return "Straight after each enquiry";
    if (campaign.trigger === "FeeDue" && offset === 0) return "On the due date";
    return `${offset} ${unit}${offset === 1 ? "" : "s"} ${campaign.trigger === "NewLead" ? "after each enquiry" : campaign.trigger === "FeeDue" ? "before the due date" : campaign.trigger === "DemoReminder" ? "before each demo" : "before each class"}`;
  }
  if (campaign.audience === "Batch") return campaign.batchName ?? "One batch";
  if (campaign.audience === "Leads") {
    const status = LEAD_STATUSES.find((s) => s.value === campaign.leadStatus)?.label;
    return [campaign.leadGroup ? `Lead group: ${campaign.leadGroup}` : null, status ? `Leads: ${status}` : campaign.leadGroup ? null : "All open leads"].filter(Boolean).join(" · ");
  }
  return AUDIENCES.ActiveParents;
}

// ---- demo mode (no server): sample data, nothing is ever sent

const APPROVED = { status: "APPROVED", rejectedReason: null, quickReplies: [] as string[], problem: null };

export const DEMO_TEMPLATES: WhatsAppTemplate[] = [
  { name: "fee_reminder", language: "en", category: "UTILITY", variables: ["1", "2", "3"], ...APPROVED, body: "Dear {{1}}, the fee of {{2}} for ACE Education (I) is due on {{3}}. Thank you!" },
  { name: "class_reminder", language: "en", category: "UTILITY", variables: ["1", "2", "3"], ...APPROVED, body: "Hello {{1}}, {{2}} has a class today at {{3}}. See you in class! 📚" },
  { name: "demo_reminder", language: "en", category: "UTILITY", variables: ["1", "2", "3", "4", "5"], ...APPROVED, body: STARTERS.find((s) => s.title === "Demo reminder")!.template.body },
  { name: "welcome_enquiry", language: "en", category: "MARKETING", variables: ["1"], ...APPROVED, body: "Hello {{1}}, thank you for asking about ACE Education (I)! 🌟 Would you like to book a free demo class? Reply STOP to stop these messages." },
  { name: "holiday_notice", language: "en", category: "UTILITY", variables: ["1", "2"], ...APPROVED, body: "Dear {{1}}, there are no classes on {{2}}. Classes continue as usual after that." },
  { name: "are_you_interested", language: "en", category: "MARKETING", variables: ["1"], ...APPROVED, quickReplies: STARTERS[0].template.quickReplies, body: STARTERS[0].template.body },
  { name: "summer_camp", language: "en", category: "MARKETING", variables: ["1"], ...APPROVED, status: "PENDING", body: "Hello {{1}}, our summer camp opens soon! ☀️ Would you like the details?" },
  { name: "free_gift", language: "en", category: "UTILITY", variables: [], ...APPROVED, status: "REJECTED", rejectedReason: "TAG_CONTENT_MISMATCH", body: "Join today and get a free gift!" },
];

const demoCampaign = (change: Partial<WhatsAppCampaign> & Pick<WhatsAppCampaign, "id" | "name" | "trigger" | "status" | "templateName">): WhatsAppCampaign => {
  const template = DEMO_TEMPLATES.find((t) => t.name === change.templateName);
  return {
    templateBody: template?.body ?? "", variables: { "1": "{parent_name}" }, audience: change.trigger === "Once" ? "ActiveParents" : null,
    batchName: null, leadStatus: null, leadGroup: null, offset: 0, scheduledAtUtc: null, createdAtUtc: "2026-12-28T06:00:00Z", lastError: null,
    total: 0, waiting: 0, sent: 0, delivered: 0, read: 0, failed: 0, skipped: 0, interested: 0, asksDetails: false, retryable: 0, retryFromUtc: null, autoRetry: false, ...change,
  };
};

export const DEMO_OVERVIEW: CampaignOverview = {
  canSend: true,
  hasReceipts: true,
  optedOut: 2,
  campaigns: [
    demoCampaign({ id: "d1", name: "New Year holiday notice", trigger: "Once", status: "Completed", templateName: "holiday_notice", variables: { "1": "{parent_name}", "2": "1 January" }, scheduledAtUtc: "2026-12-28T06:00:00Z", total: 64, sent: 61, delivered: 58, read: 47, failed: 1, skipped: 2 }),
    demoCampaign({ id: "d2", name: "Demo class invitation", trigger: "Once", status: "Scheduled", templateName: "welcome_enquiry", audience: "Leads", leadStatus: "New", scheduledAtUtc: "2027-01-04T05:30:00Z" }),
    demoCampaign({ id: "d6", name: "Are you interested?", trigger: "Once", status: "Completed", templateName: "are_you_interested", audience: "Leads", leadGroup: "Junior Readers", asksDetails: true, scheduledAtUtc: "2026-12-27T05:30:00Z", total: 128, sent: 126, delivered: 121, read: 98, failed: 2, interested: 23 }),
    demoCampaign({ id: "d3", name: "Fee reminder", trigger: "FeeDue", status: "Active", templateName: "fee_reminder", offset: 3, variables: { "1": "{parent_name}", "2": "{amount}", "3": "{due_date}" }, total: 38, sent: 38, delivered: 36, read: 31 }),
    demoCampaign({ id: "d4", name: "Class reminder", trigger: "ClassReminder", status: "Active", templateName: "class_reminder", offset: 2, variables: { "1": "{parent_name}", "2": "{child_name}", "3": "{class_time}" }, total: 212, sent: 209, delivered: 204, read: 180, failed: 3 }),
    demoCampaign({ id: "d7", name: "Demo reminder", trigger: "DemoReminder", status: "Active", templateName: "demo_reminder", offset: 2, variables: { "1": "{parent_name}", "2": "{child_name}", "3": "{demo_date}", "4": "{demo_time}", "5": "{demo_link}" }, total: 26, sent: 25, delivered: 25, read: 22, skipped: 1 }),
    demoCampaign({ id: "d5", name: "Welcome message", trigger: "NewLead", status: "Paused", templateName: "welcome_enquiry", total: 17, sent: 17, delivered: 16, read: 12 }),
  ],
};

export const DEMO_MESSAGES: CampaignMessage[] = [
  { id: "m1", name: "Meera Shah", phone: "919800000001", status: "Read", error: null, sentAtUtc: "2026-12-28T06:00:10Z", interested: true, responseAnswers: { Child: "Riya", Age: "7 years", Interest: "Phonics" } },
  { id: "m2", name: "Rohan Iyer", phone: "919800000002", status: "Delivered", error: null, sentAtUtc: "2026-12-28T06:00:11Z", interested: false, responseAnswers: null },
  { id: "m3", name: "Anita Rao", phone: "919800000003", status: "Failed", error: "This number is not on WhatsApp.", sentAtUtc: null, interested: false, responseAnswers: null },
  { id: "m4", name: "Sana Khan", phone: "", status: "Skipped", error: "No valid mobile number.", sentAtUtc: null, interested: false, responseAnswers: null },
];

export const DEMO_LOG: WhatsAppLogMessage[] = [
  { id: "l1", campaignName: "New Year holiday notice", trigger: "Once", name: "Meera Shah", phone: "919800000001", status: "Read", error: null, sentAtUtc: "2026-12-28T06:00:10Z", createdAtUtc: "2026-12-28T06:00:05Z", interested: false },
  { id: "l2", campaignName: "Are you interested?", trigger: "Once", name: "Rohan Iyer", phone: "919800000002", status: "Delivered", error: null, sentAtUtc: "2026-12-27T06:00:11Z", createdAtUtc: "2026-12-27T06:00:05Z", interested: true },
  { id: "l3", campaignName: "Fee reminder", trigger: "FeeDue", name: "Anita Rao", phone: "919800000003", status: "Failed", error: "This number is not on WhatsApp.", sentAtUtc: null, createdAtUtc: "2026-12-26T09:00:00Z", interested: false },
  { id: "l4", campaignName: "Class reminder", trigger: "ClassReminder", name: "Sana Khan", phone: "919800000004", status: "Sent", error: null, sentAtUtc: "2026-12-26T14:00:00Z", createdAtUtc: "2026-12-26T13:55:00Z", interested: false },
];

export const DEMO_GROUPS = [{ name: "Grammar", leads: 42 }, { name: "Junior Readers", leads: 57 }, { name: "Public speaking", leads: 29 }];

export const DEMO_MAX_BATCH_RECIPIENTS = 1000;

export const demoCount = ({ audience, leadGroup }: AudienceChoice): AudienceCount =>
  leadGroup ? { willReceive: DEMO_GROUPS.find((g) => g.name === leadGroup)?.leads ?? 0, noValidPhone: 0, optedOut: 0, sameNumber: 0, maxBatchRecipients: DEMO_MAX_BATCH_RECIPIENTS } :
  audience === "ActiveParents" ? { willReceive: 61, noValidPhone: 2, optedOut: 1, sameNumber: 0, maxBatchRecipients: DEMO_MAX_BATCH_RECIPIENTS }
  : audience === "Batch" ? { willReceive: 9, noValidPhone: 0, optedOut: 0, sameNumber: 0, maxBatchRecipients: DEMO_MAX_BATCH_RECIPIENTS }
  : { willReceive: 128, noValidPhone: 6, optedOut: 1, sameNumber: 3, maxBatchRecipients: DEMO_MAX_BATCH_RECIPIENTS };

export const DEMO_COMPLIANCE_LOG: ComplianceLogEntry[] = [
  { id: "c1", campaignId: "d1", campaignName: "New Year holiday notice", trigger: "Once", audience: "All active parents", audienceSize: 64, templateName: "holiday_notice", templateCategory: "UTILITY", consentConfirmed: true, createdByName: "Admin", createdAtUtc: "2026-12-28T06:00:00Z" },
  { id: "c2", campaignId: "d6", campaignName: "Are you interested?", trigger: "Once", audience: "Leads: Junior Readers", audienceSize: 128, templateName: "are_you_interested", templateCategory: "MARKETING", consentConfirmed: true, createdByName: "Admin", createdAtUtc: "2026-12-27T05:30:00Z" },
  { id: "c3", campaignId: "d3", campaignName: "Fee reminder", trigger: "FeeDue", audience: "Automation: FeeDue", audienceSize: 0, templateName: "fee_reminder", templateCategory: "UTILITY", consentConfirmed: true, createdByName: "Admin", createdAtUtc: "2026-12-20T09:00:00Z" },
];

/** WhatsApp's own wording for its marketing limit means nothing to staff; other reasons are shown as given. */
export function failureText(error: string): string {
  return /healthy ecosystem/i.test(error) ? "Blocked by WhatsApp: this person has reached its limit for marketing messages." : error;
}

/** Why a campaign is waiting and when it goes on. The server (WhatsAppCampaignService) waits an hour after too many failures. */
export function waitingText(lastError: string): string {
  const hold = /^On hold: (\d+) of the last (\d+) messages failed\. Most common reason: (.*?) A few will be tried again in an hour\.$/s.exec(lastError);
  if (hold) {
    const [, failed, total, reason] = hold;
    const why = /healthy ecosystem/i.test(reason)
      ? `WhatsApp blocked ${failed} of the last ${total} messages. It limits how many marketing messages each person gets, from all businesses together.`
      : `${failed} of the last ${total} messages failed. Most common reason: ${reason}`;
    return `On hold. ${why} About an hour after it stopped, a small test goes to the next people waiting. Failed messages are not sent again.`;
  }
  // The daily limit note already says when the rest go out.
  if (lastError.startsWith("WhatsApp's daily limit")) return `Waiting. ${lastError}`;
  // Our server's own notes, not WhatsApp's words.
  if (/^(On hold:|Trying again)/.test(lastError)) return lastError;
  return `Waiting. WhatsApp said: ${lastError} It tries again every 5 minutes.`;
}
