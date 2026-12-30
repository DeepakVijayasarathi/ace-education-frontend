import type { Lead, LeadStatus, LeadTier } from "@/api/leads";
import { utcIsoToZonedDateTime, zonedToUtcIso } from "@/lib/datetime";
import { formatTimeLabel } from "@/lib/utils";

export const STATUSES: LeadStatus[] = ["New", "Contacted", "DemoBooked", "Enrolled", "Lost"];

export const STATUS_LABEL: Record<LeadStatus, string> = {
  New: "New",
  Contacted: "Contacted",
  DemoBooked: "Demo booked",
  Enrolled: "Enrolled",
  Lost: "Lost",
};

export const STATUS_TONE: Record<LeadStatus, string> = { New: "orange", Contacted: "blue", DemoBooked: "purple", Enrolled: "green", Lost: "gray" };
export const TIER_TONE: Record<LeadTier, string> = { hot: "red", warm: "amber", cold: "blue" };

export const initials = (name: string) =>
  name.replace(/\(.*?\)/g, "").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

export function ago(iso: string): string {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return days < 30 ? `${days}d ago` : new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** The next step for each open stage, and how many days later to follow up again. */
export const NEXT_STEP: Partial<Record<LeadStatus, { status: LeadStatus; label: string; days: number | null }>> = {
  New: { status: "Contacted", label: "Mark contacted", days: 2 },
  Contacted: { status: "DemoBooked", label: "Demo booked", days: 1 },
  DemoBooked: { status: "Enrolled", label: "Enrolled", days: null },
};

const SOURCE_LABELS: Record<string, string> = {
  direct: "Direct",
  search: "Search",
  social: "Social",
  referral: "Referral",
  email: "Email",
  meta: "Meta ads",
  google_ads: "Google ads",
  whatsapp: "WhatsApp",
  whatsapp_group: "WhatsApp group",
  staff: "Added by staff",
};
export const sourceLabel = (source: string) => SOURCE_LABELS[source] ?? source;

export const isOpen = (lead: Lead) => lead.status !== "Enrolled" && lead.status !== "Lost";

/** Local calendar day as yyyy-mm-dd, `offset` days from now. */
export function day(offset = 0, from = new Date()): string {
  const d = new Date(from);
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const INDIA = "Asia/Kolkata";

/** Demos run on India time, so "today" for a demo is India's day, whatever the browser says. */
export const indiaDay = (offset = 0) => utcIsoToZonedDateTime(new Date(Date.now() + offset * 864e5).toISOString(), INDIA).date;

/** Only the time, in India time: "4:30 PM". */
export const indiaTime = (iso: string) => formatTimeLabel(utcIsoToZonedDateTime(iso, INDIA).time);

/** "Wed 30 Dec, 4:30 PM", in India time. Say so next to it. */
export function indiaDateTime(iso: string): string {
  const part = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: INDIA, ...options }).format(new Date(iso));
  return `${part({ weekday: "short" })} ${part({ day: "numeric" })} ${part({ month: "short" })}, ${indiaTime(iso)}`;
}

const DEMO_MINUTES = 30;

/** The demo is still to be held: nobody has recorded a result yet. */
const demoWaiting = (lead: Lead) => !!lead.demoAtUtc && (lead.demoStage ?? "DemoScheduled") === "DemoScheduled";

export const isDemoUpcoming = (lead: Lead) => demoWaiting(lead) && new Date(lead.demoAtUtc!).getTime() + DEMO_MINUTES * 6e4 > Date.now();

/** Once payment or enrolment has started, a new demo would only confuse the admission. */
const ADMISSION_STAGES = ["ReadyForEnrollment", "PaymentPending", "PartiallyPaid", "PaymentReceived", "Enrolled"];
export const canBookDemo = (lead: Lead) => !isDemoUpcoming(lead) && !ADMISSION_STAGES.includes(lead.demoStage ?? "");

/** The booking is still on record, but its class was cancelled. */
export const isDemoCancelled = (lead: Lead) => !!lead.demoBookingId && !lead.demoAtUtc && !lead.demoStage;

const DEMO_STAGE_LABEL: Record<NonNullable<Lead["demoStage"]>, string> = {
  DemoScheduled: "Demo booked",
  DemoCompleted: "Demo done",
  FollowUpInProgress: "Following up after the demo",
  ReadyForEnrollment: "Ready to enrol",
  PaymentPending: "Waiting for payment",
  PartiallyPaid: "Part of the fee is paid",
  PaymentReceived: "Paid, waiting to be enrolled",
  Enrolled: "Enrolled",
  NotInterested: "Cancelled or not interested",
};
export const demoStageLabel = (lead: Lead) =>
  isDemoCancelled(lead) ? "Demo cancelled" : demoWaiting(lead) && !isDemoUpcoming(lead) ? "Time has passed, result not recorded" : DEMO_STAGE_LABEL[lead.demoStage ?? "DemoScheduled"];

/** One line for the lists, while the demo is still to be held. */
export const demoLine = (lead: Lead) =>
  demoWaiting(lead) ? `${isDemoUpcoming(lead) ? "Demo" : "Demo time passed:"} ${indiaDateTime(lead.demoAtUtc!)} IST` : isOpen(lead) && isDemoCancelled(lead) ? "Demo cancelled" : null;

/** Today's demos in time order. */
export const demosToday = (leads: Lead[]) =>
  leads
    .filter((l) => isOpen(l) && demoWaiting(l) && utcIsoToZonedDateTime(l.demoAtUtc!, INDIA).date === indiaDay())
    .sort((a, b) => a.demoAtUtc!.localeCompare(b.demoAtUtc!));

/** What the search boxes look through for the child and the demo. */
export const demoSearchText = (lead: Lead) => [lead.childName, lead.demoAtUtc && indiaDateTime(lead.demoAtUtc)];

/** The age as a number for the booking form, when the parent gave one clear age. */
export const ageNumber = (text: string | null) => /^\s*(\d{1,2})\s*(y.*)?$/i.exec(text ?? "")?.[1] ?? "";

export const isOverdue = (lead: Lead) => isOpen(lead) && !!lead.followUpOn && lead.followUpOn < day();

/** Who to contact now: anything new or due, hottest first, then oldest. */
export function todaysQueue(leads: Lead[]): Lead[] {
  const today = day();
  return leads
    .filter((l) => isOpen(l) && (l.status === "New" || (!!l.followUpOn && l.followUpOn <= today)))
    .sort((a, b) => b.score - a.score || a.createdAtUtc.localeCompare(b.createdAtUtc));
}

/** The later of two copies of one lead. */
export const newerLead = (a: Lead, b: Lead | undefined) => (b && Date.parse(b.updatedAtUtc) > Date.parse(a.updatedAtUtc) ? b : a);

/** Keeps what staff typed when the saved notes changed underneath them, without dropping either. */
export function mergeNotes(before: string, latest: string, typed: string): string {
  if (typed === before) return latest;
  if (latest === before || latest === typed) return typed;
  return typed.startsWith(before) ? latest + typed.slice(before.length) : [latest, typed].filter(Boolean).join("\n");
}

/** Every group in use, in name order. */
export const groupsIn = (leads: Lead[]) => [...new Set(leads.flatMap((l) => l.groups))].sort((a, b) => a.localeCompare(b));

export const percent = (n: number, of: number) => (of ? Math.round((n / of) * 100) : 0);

/** wa.me needs the country code; a ten-digit number written without "+" is taken to be Indian. */
export function whatsAppLink(phone: string | null, text?: string): string | null {
  let digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length < 10) return null;
  if (digits.length === 10 && !phone!.trim().startsWith("+")) digits = `91${digits}`;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** A ready message for each stage. It opens in WhatsApp, where it can still be edited before sending. */
export function followUpMessage(lead: Lead): string {
  const hi = `Hi ${lead.name.trim().split(/\s+/)[0]}, this is ACE Education (I).`;
  const child = lead.childName?.trim();
  if (isOpen(lead) && isDemoUpcoming(lead)) {
    return `${hi} ${child ? `${child}'s` : "Your child's"} demo class is on ${indiaDateTime(lead.demoAtUtc!)} India time. Does this time still suit you?`;
  }
  if (lead.demoStage === "DemoCompleted" || lead.demoStage === "FollowUpInProgress") return `${hi} Thank you for joining the demo class. Do you have any questions, or would you like to enrol?`;
  if (isOpen(lead) && lead.demoAtUtc && demoWaiting(lead)) return `${hi} Following up about ${child ? `${child}'s` : "your child's"} demo class. Do you have any questions, or would you like another time?`;
  if (lead.status === "DemoBooked" && isDemoCancelled(lead)) return `${hi} The demo class was cancelled. Would you like to choose another time?`;
  if (lead.status === "DemoBooked") return `${hi} Following up about the demo class. Is the time still convenient, and do you have any questions?`;
  if (lead.status === "Contacted") return `${hi} Just following up. Would you like to book a demo class for your child? Tell me a time that suits you.`;
  if (!lead.childAge || !lead.interest) return `${hi} Thanks for your message. Could you tell me your child's age and which programme you are looking for?`;
  return `${hi} Thanks for your enquiry. Would you like to book a demo class for your child?`;
}

/** CSV with a leading apostrophe on anything a spreadsheet would run as a formula. */
export function toCsv(rows: (string | number | null | undefined)[][]): string {
  const cell = (value: string | number | null | undefined) => {
    let text = String(value ?? "");
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  return rows.map((r) => r.map(cell).join(",")).join("\r\n");
}

const sample = (id: string, over: Partial<Lead>): Lead => ({
  id,
  createdAtUtc: new Date(Date.now() - 36e5 * 5).toISOString(),
  updatedAtUtc: new Date(Date.now() - 36e5 * 5).toISOString(),
  name: "Sample parent",
  phone: "9876500001",
  email: "parent@example.com",
  childName: null,
  childAge: "6",
  city: "Indore",
  country: "India",
  message: null,
  interest: null,
  source: "direct",
  campaign: null,
  ad: null,
  landingPage: "/",
  page: "/contact",
  referrer: null,
  score: 55,
  tier: "warm",
  reasons: ["Phone number given", "Child is in our age range", "Email given"],
  status: "New",
  followUpOn: day(),
  notes: null,
  groups: [],
  demoBookingId: null,
  demoAtUtc: null,
  demoStage: null,
  ...over,
});

/** Free times for demo mode, when there is no server to ask. */
export const sampleSlots = (date: string) =>
  ["10:00", "11:30", "16:30", "18:00"].map((time) => {
    const startAtUtc = zonedToUtcIso(date, time, INDIA);
    return { startAtUtc, endAtUtc: new Date(new Date(startAtUtc).getTime() + DEMO_MINUTES * 6e4).toISOString() };
  });

/** Shown only in demo mode, when no API is configured. */
export const DEMO_LEADS: Lead[] = [
  sample("demo-1", { name: "Neha Sharma", childName: "Aarav", score: 90, tier: "hot", source: "meta", message: "Looking for phonics classes." }),
  sample("demo-2", { name: "Vikram Nair", childAge: "9", status: "Contacted", source: "search", followUpOn: day(-1) }),
  sample("demo-3", { name: "Sara Khan", status: "DemoBooked", source: "whatsapp", followUpOn: day(1), groups: ["Grammar", "Public speaking"], childName: "Zoya", demoBookingId: "sample-3", demoAtUtc: zonedToUtcIso(indiaDay(1), "16:30", INDIA), demoStage: "DemoScheduled" }),
  sample("demo-4", { name: "Rohan Mehta", status: "DemoBooked", source: "meta", followUpOn: day(1), childName: "Diya", demoBookingId: "sample-4", demoAtUtc: zonedToUtcIso(indiaDay(), "18:00", INDIA), demoStage: "DemoScheduled" }),
];

/** As on the server: staff notes and the WhatsApp chat together. */
export const NOTES_MAX = 20000;

const BOT_LINE = /^\[(\d{2} \w{3}) (\d{2}):(\d{2})\] WhatsApp: (.*)$/;

/** The bot writes its log into the notes. Staff see and edit only their own lines; the bot's are shown as a chat. */
export const staffNotes = (notes: string) => notes.split("\n").filter((l) => !BOT_LINE.test(l)).join("\n");
export const botNotes = (notes: string) => notes.split("\n").filter((l) => BOT_LINE.test(l)).join("\n");
/** The full notes again, after staff changed their part. */
export const withStaffNotes = (notes: string, staff: string) => [botNotes(notes), staff].filter(Boolean).join("\n");

export interface ChatItem { from: "parent" | "bot" | "event"; text: string; day: string; time: string; strong?: boolean; bad?: boolean }

/** What the bot asked before each kind of answer; the log holds only the answer. */
const ASKED: [string, string][] = [
  ["Name: ", "What is your name?"],
  ["Child's name: ", "What is your child's name?"],
  ["Child's age: ", "How old is your child?"],
  ["Course: ", "Which course are you interested in?"],
  ["Chose demo day ", "Which day suits you for a free demo class?"],
  ["CALLBACK REQUESTED: ", "When is a good time for our counsellor to call you?"],
];

export function chatFromNotes(notes: string): ChatItem[] {
  return notes.split("\n").flatMap((line): ChatItem[] => {
    const match = BOT_LINE.exec(line);
    if (!match) return [];
    const [, day, hour, minute, text] = match;
    const at = { day, time: `${Number(hour) % 12 || 12}:${minute} ${Number(hour) < 12 ? "am" : "pm"}` };
    const asked = ASKED.find(([label]) => text.startsWith(label));
    if (asked) {
      const [, answer, extra] = /^(.*?)(?: \((no free demo time)\))?$/.exec(text.slice(asked[0].length))!;
      return [
        { from: "bot", text: asked[1], ...at },
        { from: "parent", text: answer, ...at },
        ...(extra ? [{ from: "event" as const, text: "No free demo time to offer", ...at }] : []),
        ...(asked[0].startsWith("CALLBACK") ? [{ from: "event" as const, text: `📞 Call requested: ${answer}`, strong: true, ...at }] : []),
      ];
    }
    if (text === "INTERESTED: replied Interested") return [{ from: "parent", text: "INTERESTED", ...at }];
    if (text.startsWith("Sent: ")) return [{ from: "bot", text: text.slice(6), ...at }];
    if (text.startsWith("Wrote: ")) return [{ from: "parent", text: text.slice(7), ...at }];
    if (text.startsWith("NOT DELIVERED: ")) return [{ from: "event", text: `⚠️ The last message was not delivered. ${text.slice(15)}`, bad: true, ...at }];
    const sent = /^Sent (.*) \(ACE can't show it\)$/.exec(text);
    if (sent) return [{ from: "parent", text: `📎 Sent ${sent[1]}. ACE can't show it, so they were asked to type instead.`, ...at }];
    const demo = /^DEMO (BOOKED|MOVED|CANCELLED): (.*)$/.exec(text);
    if (demo) return [{ from: "event", text: `${demo[1] === "CANCELLED" ? "❌" : "✅"} Demo ${demo[1].toLowerCase()}: ${demo[2]}`, strong: demo[1] !== "CANCELLED", ...at }];
    return [{ from: "event", text, ...at }];
  });
}
