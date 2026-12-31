import type { Role, ShellRole } from "@/types";
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  BookOpen,
  Layers,
  CalendarDays,
  CalendarClock,
  FolderOpen,
  Receipt,
  Landmark,
  Wallet,
  Ban,
  BarChart3,
  Mail,
  Plug,
  ClipboardCheck,
  Settings,
  ClipboardList,
  CalendarOff,
  Banknote,
  Bell,
  UserX,
  CreditCard,
  History,
  CalendarRange,
  UserSearch,
  UserCog,
  Link2,
  KanbanSquare,
  TrendingUp,
  Gauge,
  Globe,
  FileBarChart,
  FileText,
  ScrollText,
  ShoppingBag,
  Star,
  PencilRuler,
  Sparkles,
  Video,
  Building2,
  Activity,
  MessageCircleQuestion,
  LifeBuoy,
  Radar,
  type LucideIcon,
  IdCard,
  GraduationCap,
  ArrowRightLeft,
  AlarmClock,
  Award,
  CalendarCheck,
  MessageCircle,
  Gamepad2,
} from "lucide-react";

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
  badge?: string;
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

export const ADMIN_NAV: NavSection[] = [
  { items: [{ label: "Dashboard", to: "/admin", icon: LayoutDashboard, end: true }] },
  {
    title: "Admissions",
    items: [
      { label: "Enrollment Review", to: "/admin/enrollments", icon: ClipboardCheck },
      { label: "Alumni", to: "/admin/alumni", icon: GraduationCap },
      { label: "Student Records", to: "/admin/student-records", icon: IdCard },
      { label: "Store Inquiries", to: "/admin/store-inquiries", icon: ShoppingBag },
    ],
  },
  {
    title: "Academics",
    items: [
      { label: "Courses", to: "/admin/courses", icon: BookOpen },
      { label: "Lesson Plans", to: "/admin/lesson-plans", icon: PencilRuler },
      { label: "Certificates", to: "/admin/certificates", icon: Star },
      { label: "Exams & Results", to: "/admin/exams", icon: ClipboardList },
      { label: "Curriculum", to: "/admin/curriculum", icon: BookOpen },
      { label: "Departments", to: "/admin/departments", icon: Building2 },
      { label: "Batches", to: "/admin/batches", icon: Layers },
      { label: "Content & Resources", to: "/admin/resources", icon: FolderOpen },
      { label: "Quiz Bank", to: "/admin/quiz-bank", icon: Sparkles },
      { label: "Activity Bank", to: "/admin/activity-bank", icon: PencilRuler },
    ],
  },
  {
    title: "Classes",
    items: [
      { label: "Academic Calendar", to: "/admin/calendar", icon: CalendarDays },
      { label: "Sessions", to: "/admin/sessions", icon: CalendarClock },
      { label: "Batch Transfers", to: "/admin/batch-transfers", icon: ArrowRightLeft },
      { label: "Recordings", to: "/admin/recordings", icon: Video },
      { label: "Teacher Availability", to: "/admin/availability", icon: CalendarRange },
    ],
  },
  {
    title: "Parent Support",
    items: [
      { label: "Parent Tickets", to: "/admin/support-tickets", icon: LifeBuoy },
      { label: "Parent Feedback", to: "/admin/parent-feedback", icon: Star },
      { label: "Doubt Chatbot", to: "/admin/chatbot", icon: MessageCircleQuestion },
    ],
  },
  {
    title: "Finance",
    items: [
      { label: "Billing & Finance", to: "/admin/billing", icon: Receipt },
      { label: "Expenses", to: "/admin/expenses", icon: Banknote },
      { label: "Scholarships", to: "/admin/scholarships", icon: Award },
      { label: "Overdue & Promises", to: "/admin/overdue", icon: AlarmClock },
      { label: "Packages & Subscriptions", to: "/admin/packages", icon: CreditCard },
      { label: "Fee Suspension", to: "/admin/fee-suspension", icon: Ban, badge: "2" },
      { label: "Payment Gateway Mapping", to: "/admin/payment-mapping", icon: Landmark },
      { label: "International", to: "/admin/marketing/international", icon: Globe },
      { label: "Teacher Payouts", to: "/admin/payouts", icon: Wallet },
      { label: "Payout Approvals", to: "/admin/payout-approvals", icon: ClipboardCheck },
    ],
  },
  {
    title: "Team",
    items: [
      { label: "Users", to: "/admin/users", icon: Users },
      { label: "Staff Attendance", to: "/admin/staff-attendance", icon: CalendarCheck },
      { label: "Search Users", to: "/admin/search-users", icon: UserSearch },
      { label: "Account Deletion", to: "/admin/deletion-requests", icon: UserX },
      { label: "Roles & Permissions", to: "/admin/permissions", icon: ShieldCheck },
      { label: "Leave Management", to: "/admin/leave", icon: CalendarOff },
      { label: "Staff Leave", to: "/admin/staff-leave", icon: CalendarOff },
    ],
  },
  {
    title: "Reports & Email",
    items: [
      { label: "Reports & Analytics", to: "/admin/reports", icon: BarChart3 },
      { label: "Progress Reports", to: "/admin/progress-reports", icon: ScrollText },
      { label: "Bulk Email", to: "/admin/bulk-email", icon: Mail },
      { label: "Bulk Email History", to: "/admin/bulk-email/history", icon: History },
      { label: "WhatsApp Campaigns", to: "/admin/whatsapp-campaigns", icon: MessageCircle },
      { label: "WhatsApp Log", to: "/admin/whatsapp-log", icon: History },
      { label: "WhatsApp Templates", to: "/admin/whatsapp-templates", icon: FileText },
      { label: "Email Templates", to: "/admin/email-templates", icon: FileText },
    ],
  },
  {
    title: "Marketing",
    items: [
      { label: "Lead Dashboard", to: "/admin/marketing", icon: Sparkles, end: true },
      { label: "Today's Queue", to: "/admin/marketing/queue", icon: CalendarClock },
      { label: "Follow-ups", to: "/admin/marketing/follow-ups", icon: CalendarDays },
      { label: "Pipeline", to: "/admin/marketing/pipeline", icon: KanbanSquare },
      { label: "All Enquiries", to: "/admin/marketing/enquiries", icon: UserSearch },
      { label: "Lead Groups", to: "/admin/marketing/groups", icon: Users },
      { label: "Lead Sources", to: "/admin/marketing/integrations", icon: Plug },
      { label: "Scoring Rules", to: "/admin/marketing/rules", icon: Gauge },
      { label: "Referrals", to: "/admin/marketing/referrals", icon: Users },
      { label: "Renewals", to: "/admin/marketing/renewals", icon: CalendarClock },
    ],
  },
  {
    title: "Website & SEO",
    items: [
      { label: "Blog", to: "/admin/marketing/blog", icon: FileText },
      { label: "SEO Center", to: "/admin/marketing/seo", icon: BarChart3 },
      { label: "Ads Strategy", to: "/admin/marketing/ads", icon: TrendingUp },
    ],
  },
  {
    title: "System",
    items: [
      { label: "Settings & Branding", to: "/admin/settings", icon: Settings },
      { label: "WhatsApp Bot", to: "/admin/whatsapp-bot", icon: MessageCircle },
      { label: "Server Monitoring", to: "/admin/monitoring", icon: Activity },
    ],
  },
];

export const TEACHER_NAV: NavSection[] = [
  { items: [{ label: "Dashboard", to: "/teacher", icon: LayoutDashboard, end: true }] },
  {
    title: "Teaching",
    items: [
      // "Live Classroom" used to be a separate nav item here, hardcoding a demo-mode-only
      // mock session id ("s-1") that always 404'd in real API mode. No fixed session id can
      // ever be right for a permanent sidebar link — "Start Class" on My Classes is the one
      // entry point that actually knows which session/room to join (see MyClasses.tsx's
      // startClass()) — so rather than point a second item at this same screen (which
      // produced a duplicate-key warning and a confusing "two links, one destination" UI),
      // My Classes is the only entry point now.
      { label: "My Classes", to: "/teacher/classes", icon: CalendarClock },
      { label: "My Students", to: "/teacher/students", icon: Users },
      { label: "Progress Levels", to: "/teacher/curriculum", icon: BookOpen },
      { label: "Lesson Plans", to: "/teacher/lesson-plans", icon: PencilRuler },
      { label: "Exams & Results", to: "/teacher/exams", icon: ClipboardList },
      { label: "Attendance & Records", to: "/teacher/attendance", icon: ClipboardList },
      { label: "Recordings", to: "/teacher/recordings", icon: Video },
      { label: "Demo Feedback", to: "/teacher/demo-feedback", icon: ClipboardCheck, badge: "1" },
      { label: "Student Doubts", to: "/teacher/doubts", icon: MessageCircleQuestion },
    ],
  },
  {
    title: "My Account",
    items: [
      { label: "Leave Management", to: "/teacher/leave", icon: CalendarOff },
      { label: "My Attendance", to: "/teacher/my-attendance", icon: CalendarCheck },
      { label: "My Payout", to: "/teacher/payout", icon: Banknote },
      { label: "Resources", to: "/teacher/resources", icon: FolderOpen },
    ],
  },
];

export const PARENT_NAV: NavSection[] = [
  { items: [{ label: "Dashboard", to: "/parent", icon: LayoutDashboard, end: true }] },
  {
    title: "Learning",
    items: [
      { label: "Schedule & Live Class", to: "/parent/schedule", icon: CalendarClock },
      { label: "Learning Progress", to: "/parent/progress", icon: BookOpen },
      { label: "Learning Games", to: "/parent/games", icon: Gamepad2 },
      { label: "Documents & ID Card", to: "/parent/documents", icon: IdCard },
      { label: "Exams & Report Cards", to: "/parent/results", icon: ClipboardList },
      { label: "Resources", to: "/parent/resources", icon: FolderOpen },
      { label: "Recordings", to: "/parent/recordings", icon: Video },
      { label: "Student View", to: "/student", icon: Sparkles },
    ],
  },
  {
    title: "Account",
    items: [
      { label: "Payments & Billing", to: "/parent/billing", icon: CreditCard },
      { label: "Notifications & Reports", to: "/parent/notifications", icon: Bell },
      { label: "Help & Support", to: "/parent/support", icon: LifeBuoy },
      { label: "Refer a Friend", to: "/parent/referrals", icon: Users },
    ],
  },
];

export const SUBADMIN_NAV: NavSection[] = [
  { items: [{ label: "Dashboard", to: "/subadmin", icon: LayoutDashboard, end: true }] },
  {
    title: "Access",
    items: [
      { label: "My Permissions", to: "/subadmin/permissions", icon: ShieldCheck },
      { label: "Integrations", to: "/subadmin/integrations", icon: Plug },
    ],
  },
  {
    title: "Delegated Work",
    items: [
      { label: "Academic Calendar", to: "/subadmin/calendar", icon: CalendarDays },
      { label: "Sessions", to: "/subadmin/sessions", icon: CalendarClock },
      { label: "Batch Transfers", to: "/subadmin/batch-transfers", icon: ArrowRightLeft },
      { label: "My Leave", to: "/subadmin/my-leave", icon: CalendarOff },
      { label: "My Attendance", to: "/subadmin/my-attendance", icon: CalendarCheck },
      { label: "Search Users", to: "/subadmin/search-users", icon: UserSearch },
      { label: "Parent Tickets", to: "/subadmin/support-tickets", icon: LifeBuoy },
      { label: "Assigned Reports", to: "/subadmin/reports", icon: BarChart3 },
      { label: "Audit Log", to: "/subadmin/audit-log", icon: History },
    ],
  },
  // Demo/loading fallback only: the real sidebar is DB-driven and module-gated, adding a
  // Courses/Content/Finance/... item per module this account holds (EnsureSubAdminModuleMenusAsync).
  {
    title: "Content",
    items: [{ label: "Content & Resources", to: "/subadmin/resources", icon: FolderOpen }],
  },
  {
    title: "More",
    items: [
      { label: "Student Records", to: "/subadmin/student-records", icon: IdCard },
      { label: "Alumni", to: "/subadmin/alumni", icon: GraduationCap },
      { label: "Exams & Results", to: "/subadmin/exams", icon: ClipboardList },
      { label: "Certificates", to: "/subadmin/certificates", icon: Star },
      { label: "Lesson Plans", to: "/subadmin/lesson-plans", icon: PencilRuler },
      { label: "Overdue & Promises", to: "/subadmin/overdue", icon: AlarmClock },
      { label: "Scholarships", to: "/subadmin/scholarships", icon: Award },
      { label: "Expenses", to: "/subadmin/expenses", icon: Banknote },
      { label: "Staff Attendance", to: "/subadmin/staff-attendance", icon: CalendarCheck },
    ],
  },
];

export const ADMISSION_NAV: NavSection[] = [
  { items: [{ label: "Dashboard", to: "/admission", icon: LayoutDashboard, end: true }] },
  {
    title: "Pipeline",
    items: [
      { label: "Demo Scheduling", to: "/admission/demo-scheduling", icon: CalendarClock },
      { label: "Teacher Assignment", to: "/admission/demo-teacher-assignment", icon: UserCog },
      { label: "Demo Feedback", to: "/admission/demo-feedback", icon: ClipboardCheck },
      { label: "Conversion Board", to: "/admission/conversion", icon: KanbanSquare },
      { label: "Academic Calendar", to: "/admission/calendar", icon: CalendarDays },
      { label: "Sessions", to: "/admission/sessions", icon: CalendarClock },
      { label: "My Leave", to: "/admission/my-leave", icon: CalendarOff },
      { label: "My Attendance", to: "/admission/my-attendance", icon: CalendarCheck },
    ],
  },
  {
    title: "CRM",
    items: [
      { label: "Leads & Parents", to: "/admission/leads", icon: UserSearch },
      { label: "Search Users", to: "/admission/search-users", icon: UserSearch },
      { label: "Payment Tracking", to: "/admission/payments", icon: Link2 },
    ],
  },
  {
    title: "Insights",
    items: [
      { label: "Reports", to: "/admission/reports", icon: BarChart3 },
      { label: "Parent Feedback", to: "/admission/parent-feedback", icon: Star },
    ],
  },
];

export const COORDINATOR_NAV: NavSection[] = [
  { items: [{ label: "Dashboard", to: "/coordinator", icon: LayoutDashboard, end: true }] },
  {
    title: "Monitoring",
    items: [
      { label: "Academic Calendar", to: "/coordinator/calendar", icon: CalendarDays },
      { label: "Teacher Availability", to: "/coordinator/availability", icon: CalendarRange },
      { label: "Sessions", to: "/coordinator/sessions", icon: CalendarClock },
      { label: "My Leave", to: "/coordinator/my-leave", icon: CalendarOff },
      { label: "My Attendance", to: "/coordinator/my-attendance", icon: CalendarCheck },
      { label: "Recordings", to: "/coordinator/recordings", icon: Video },
    ],
  },
];

export const MANAGEMENT_NAV: NavSection[] = [
  { items: [{ label: "Executive Overview", to: "/management", icon: LayoutDashboard, end: true }] },
  {
    title: "Performance",
    items: [
      { label: "Revenue & Courses", to: "/management/revenue", icon: TrendingUp },
      { label: "Teacher & Batch Performance", to: "/management/performance", icon: Gauge },
      { label: "Academic Calendar", to: "/management/calendar", icon: CalendarDays },
      { label: "Sessions", to: "/management/sessions", icon: CalendarClock },
      { label: "My Leave", to: "/management/my-leave", icon: CalendarOff },
      { label: "My Attendance", to: "/management/my-attendance", icon: CalendarCheck },
      { label: "Recordings", to: "/management/recordings", icon: Video },
      { label: "Payout Approvals", to: "/management/payout-approvals", icon: ClipboardCheck },
    ],
  },
  {
    title: "Insights",
    items: [{ label: "Reports", to: "/management/reports", icon: FileBarChart }],
  },
];

export const STUDENT_NAV: NavSection[] = [
  { items: [
    { label: "My Learning", to: "/student", icon: Sparkles, end: true },
    { label: "Learning Games", to: "/student/games", icon: Gamepad2 },
    { label: "Exams & Report Cards", to: "/student/results", icon: ClipboardList },
  ] },
];

// Demo-mode / loading fallback for the "itadmin" portal — mirrors the *real*, DB-seeded
// itadmin menu (DatabaseInitializer.EnsureItAdminMenuAsync), not ADMIN_NAV verbatim (that
// static array predates a couple of backend-only additions and carries one admin-only
// extra — "Search Users" — this list intentionally matches what IT Admin actually gets).
export const ITADMIN_NAV: NavSection[] = [
  { items: [{ label: "Overall Dashboard", to: "/itadmin", icon: LayoutDashboard, end: true }] },
  {
    title: "Academics",
    items: [
      { label: "Courses", to: "/itadmin/courses", icon: BookOpen },
      { label: "Departments", to: "/itadmin/departments", icon: Building2 },
      { label: "Batches", to: "/itadmin/batches", icon: Layers },
      { label: "Academic Calendar", to: "/itadmin/calendar", icon: CalendarDays },
      { label: "Sessions", to: "/itadmin/sessions", icon: CalendarClock },
      { label: "Quiz Bank", to: "/itadmin/quiz-bank", icon: Sparkles },
      { label: "Activity Bank", to: "/itadmin/activity-bank", icon: PencilRuler },
    ],
  },
  {
    title: "People",
    items: [
      { label: "Users", to: "/itadmin/users", icon: Users },
      { label: "Roles & Permissions", to: "/itadmin/permissions", icon: ShieldCheck },
      { label: "Enrollment Review", to: "/itadmin/enrollments", icon: ClipboardCheck },
      { label: "Store Inquiries", to: "/itadmin/store-inquiries", icon: ShoppingBag },
      { label: "Leave Management", to: "/itadmin/leave", icon: CalendarOff },
      { label: "Teacher Availability", to: "/itadmin/availability", icon: CalendarRange },
    ],
  },
  {
    title: "Content",
    items: [{ label: "Content & Resources", to: "/itadmin/resources", icon: FolderOpen }],
  },
  {
    title: "Finance",
    items: [
      { label: "Billing & Finance", to: "/itadmin/billing", icon: Receipt },
      { label: "Packages & Subscriptions", to: "/itadmin/packages", icon: CreditCard },
      { label: "Payment Gateway Mapping", to: "/itadmin/payment-mapping", icon: Landmark },
      { label: "Teacher Payouts", to: "/itadmin/payouts", icon: Wallet },
      { label: "Fee Suspension", to: "/itadmin/fee-suspension", icon: Ban },
    ],
  },
  {
    title: "Insights",
    items: [
      { label: "Reports & Analytics", to: "/itadmin/reports", icon: BarChart3 },
      { label: "Bulk Email", to: "/itadmin/bulk-email", icon: Mail },
      { label: "Bulk Email History", to: "/itadmin/bulk-email/history", icon: History },
      { label: "Email Templates", to: "/itadmin/email-templates", icon: FileText },
      { label: "Progress Reports", to: "/itadmin/progress-reports", icon: ScrollText },
      { label: "Doubt Chatbot", to: "/itadmin/chatbot", icon: MessageCircleQuestion },
    ],
  },
  {
    title: "System",
    items: [
      { label: "Settings & Branding", to: "/itadmin/settings", icon: Settings },
      { label: "Server Monitoring", to: "/itadmin/monitoring", icon: Activity },
      { label: "Class Session Logs", to: "/itadmin/class-logs", icon: Radar },
    ],
  },
  {
    title: "More",
    items: [
      { label: "My Attendance", to: "/itadmin/my-attendance", icon: CalendarCheck },
    ],
  },
];

// Demo-mode / loading fallback for the "executive" (Founder Dashboard) portal — mirrors the
// real, DB-seeded menu (DatabaseInitializer.EnsureExecutiveMenuAsync). The live sidebar is
// filtered by the role's module grants; this static copy only shows before that loads.
export const EXECUTIVE_NAV: NavSection[] = [
  { items: [{ label: "Founder Dashboard", to: "/executive", icon: LayoutDashboard, end: true }] },
  {
    title: "Management",
    items: [
      { label: "Revenue & Courses", to: "/executive/revenue", icon: TrendingUp },
      { label: "Teacher & Batch Performance", to: "/executive/performance", icon: Gauge },
      { label: "Management Reports", to: "/executive/management-reports", icon: FileBarChart },
    ],
  },
  {
    title: "Academics",
    items: [
      { label: "Courses", to: "/executive/courses", icon: BookOpen },
      { label: "Departments", to: "/executive/departments", icon: Building2 },
      { label: "Batches", to: "/executive/batches", icon: Layers },
      { label: "Academic Calendar", to: "/executive/calendar", icon: CalendarDays },
      { label: "Sessions", to: "/executive/sessions", icon: CalendarClock },
      { label: "Recordings", to: "/executive/recordings", icon: Video },
      { label: "Quiz Bank", to: "/executive/quiz-bank", icon: Sparkles },
      { label: "Activity Bank", to: "/executive/activity-bank", icon: PencilRuler },
    ],
  },
  {
    title: "People",
    items: [
      { label: "Users", to: "/executive/users", icon: Users },
      { label: "Roles & Permissions", to: "/executive/permissions", icon: ShieldCheck },
      { label: "Enrollment Review", to: "/executive/enrollments", icon: ClipboardCheck },
      { label: "Store Inquiries", to: "/executive/store-inquiries", icon: ShoppingBag },
      { label: "Parent Feedback", to: "/executive/parent-feedback", icon: Star },
      { label: "Parent Tickets", to: "/executive/support-tickets", icon: LifeBuoy },
      { label: "Leave Management", to: "/executive/leave", icon: CalendarOff },
      { label: "Staff Leave", to: "/executive/staff-leave", icon: CalendarOff },
      { label: "Teacher Availability", to: "/executive/availability", icon: CalendarRange },
    ],
  },
  {
    title: "Content",
    items: [{ label: "Content & Resources", to: "/executive/resources", icon: FolderOpen }],
  },
  {
    title: "Finance",
    items: [
      { label: "Billing & Finance", to: "/executive/billing", icon: Receipt },
      { label: "Packages & Subscriptions", to: "/executive/packages", icon: CreditCard },
      { label: "Payment Gateway Mapping", to: "/executive/payment-mapping", icon: Landmark },
      { label: "Teacher Payouts", to: "/executive/payouts", icon: Wallet },
      { label: "Payout Approvals", to: "/executive/payout-approvals", icon: ClipboardCheck },
      { label: "Fee Suspension", to: "/executive/fee-suspension", icon: Ban },
    ],
  },
  {
    title: "Insights",
    items: [
      { label: "Reports & Analytics", to: "/executive/reports", icon: BarChart3 },
      { label: "Bulk Email", to: "/executive/bulk-email", icon: Mail },
      { label: "Bulk Email History", to: "/executive/bulk-email/history", icon: History },
      { label: "Email Templates", to: "/executive/email-templates", icon: FileText },
      { label: "Progress Reports", to: "/executive/progress-reports", icon: ScrollText },
      { label: "Doubt Chatbot", to: "/executive/chatbot", icon: MessageCircleQuestion },
    ],
  },
  {
    title: "System",
    items: [
      { label: "Settings & Branding", to: "/executive/settings", icon: Settings },
      { label: "Server Monitoring", to: "/executive/monitoring", icon: Activity },
      { label: "Class Session Logs", to: "/executive/class-logs", icon: Radar },
    ],
  },
  {
    title: "More",
    items: [
      { label: "My Attendance", to: "/executive/my-attendance", icon: CalendarCheck },
    ],
  },
];

export const NAV_BY_ROLE: Record<ShellRole, NavSection[]> = {
  admin: ADMIN_NAV,
  teacher: TEACHER_NAV,
  parent: PARENT_NAV,
  subadmin: SUBADMIN_NAV,
  admission: ADMISSION_NAV,
  coordinator: COORDINATOR_NAV,
  management: MANAGEMENT_NAV,
  student: STUDENT_NAV,
  itadmin: ITADMIN_NAV,
  executive: EXECUTIVE_NAV,
};

/** The View permission the API asks for behind each staff page (the first part of the address after the portal). */
const PAGES_BY_MODULE: Record<string, string[]> = {
  Admission: ["student-records", "enrollments", "leads", "demo-scheduling", "demo-teacher-assignment", "demo-feedback", "conversion", "store-inquiries", "parent-feedback", "marketing"],
  UserManagement: ["users", "search-users", "alumni", "deletion-requests", "staff-attendance", "staff-leave"],
  CourseBatchManagement: ["courses", "departments", "batches", "quiz-bank", "activity-bank", "exams", "certificates", "lesson-plans", "batch-transfers", "curriculum"],
  SessionCalendarManagement: ["calendar", "sessions", "recordings", "availability"],
  ContentAccessManagement: ["resources"],
  BillingFinance: ["billing", "packages", "payment-mapping", "fee-suspension", "payments", "overdue", "scholarships", "expenses"],
  Payouts: ["payouts", "payout-approvals", "staff-payroll"],
  ReportsAnalytics: ["reports", "management-reports", "revenue", "performance"],
  Communication: ["bulk-email", "email-templates", "progress-reports", "chatbot"],
  LeaveManagement: ["leave"],
  SupportTickets: ["support-tickets"],
  Settings: ["settings", "integrations"],
  SystemMonitoring: ["monitoring"],
  ClassSessionLogs: ["class-logs"],
};
const MODULE_BY_PAGE = new Map(Object.entries(PAGES_BY_MODULE).flatMap(([module, pages]) => pages.map((page) => [page, module] as const)));

/** Pages the API keeps for Admin and Sub Admin accounts, whatever an Admission Team account is granted. */
const NOT_FOR_ADMISSION_TEAM = ["overdue", "scholarships", "expenses", "recordings", "class-logs"];

/**
 * Whether the signed-in account can use a page, so one it can't says so plainly instead of loading
 * and failing. Display only: the API decides what an account may really see or do.
 */
export function canOpenPage(path: string, accountRole: Role | null, canView: (module: string) => boolean): boolean {
  const [portal, page] = path.split("/").filter(Boolean);
  if (!page || portal === "teacher" || portal === "parent" || portal === "student") return true;
  if (accountRole === "admission" && NOT_FOR_ADMISSION_TEAM.includes(page)) return false;
  // Founder and IT Admin edit everyone's permissions here; for the others it is their own, read-only.
  const module = page === "permissions" && (portal === "executive" || portal === "itadmin") ? "UserManagement" : MODULE_BY_PAGE.get(page);
  return !module || canView(module);
}
