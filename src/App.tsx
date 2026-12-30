import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { ViewAsBanner } from "@/components/ViewAsBanner";
import { AppShell } from "@/components/AppShell";
import { RequireAuth } from "@/components/RequireAuth";
import { Logo } from "@/components/Logo";
import { AppErrorBoundary } from "@/components/AppErrorBoundary";

const MarketingHome = lazy(() => import("@/features/marketing/Home"));
const SiteCourses = lazy(() => import("@/features/marketing/SitePages").then((m) => ({ default: m.Courses })));
const SiteGallery = lazy(() => import("@/features/marketing/SitePages").then((m) => ({ default: m.Gallery })));
const SiteAbout = lazy(() => import("@/features/marketing/SitePages").then((m) => ({ default: m.About })));
const SiteContact = lazy(() => import("@/features/marketing/SitePages").then((m) => ({ default: m.Contact })));
const SiteEnroll = lazy(() => import("@/features/marketing/SitePages").then((m) => ({ default: m.Enroll })));
const SiteTermsConditions = lazy(() => import("@/features/marketing/SitePages").then((m) => ({ default: m.TermsConditions })));
const SitePrivacyPolicy = lazy(() => import("@/features/marketing/SitePages").then((m) => ({ default: m.PrivacyPolicy })));
const SiteBlog = lazy(() => import("@/features/marketing/BlogPages").then((m) => ({ default: m.BlogList })));
const SiteArticle = lazy(() => import("@/features/marketing/BlogPages").then((m) => ({ default: m.BlogArticle })));
const Store = lazy(() => import("@/features/marketing/Store"));
const Login = lazy(() => import("@/features/auth/Login"));
const PortalSelect = lazy(() => import("@/features/auth/PortalSelect"));
const ForgotPin = lazy(() => import("@/features/auth/ForgotPin"));
const ResetPin = lazy(() => import("@/features/auth/ResetPin"));
const NotFound = lazy(() => import("@/features/auth/NotFound"));
const AdmissionPayment = lazy(() => import("@/features/public/AdmissionPayment"));
const Terms = lazy(() => import("@/features/public/Terms"));

const AdminDashboard = lazy(() => import("@/features/admin/Dashboard"));
const FounderDashboard = lazy(() => import("@/features/founder/Dashboard"));
const AdminUsers = lazy(() => import("@/features/admin/Users"));
const AdminPermissions = lazy(() => import("@/features/admin/Permissions"));
const AdminCourses = lazy(() => import("@/features/admin/Courses"));
const AdminDepartments = lazy(() => import("@/features/admin/Departments"));
const AdminQuizQuestions = lazy(() => import("@/features/admin/QuizQuestions"));
const AdminActivityBank = lazy(() => import("@/features/admin/ActivityBank"));
const AdminBatches = lazy(() => import("@/features/admin/Batches"));
const AdminAcademicCalendar = lazy(() => import("@/features/admin/AcademicCalendar"));
const AdminSessions = lazy(() => import("@/features/admin/Sessions"));
const AdminRecordings = lazy(() => import("@/features/admin/Recordings"));
const AdminResources = lazy(() => import("@/features/admin/Resources"));
const AdminBilling = lazy(() => import("@/features/admin/Billing"));
const AdminPackages = lazy(() => import("@/features/admin/Packages"));
const AdminPaymentMapping = lazy(() => import("@/features/admin/PaymentMapping"));
const AdminPayouts = lazy(() => import("@/features/admin/Payouts"));
const AdminFeeSuspension = lazy(() => import("@/features/admin/FeeSuspension"));
const AdminReports = lazy(() => import("@/features/admin/Reports"));
const ParentFeedbackReport = lazy(() => import("@/features/admin/ParentFeedback"));
const SupportTicketsQueue = lazy(() => import("@/features/admin/SupportTickets"));
const PayoutApprovals = lazy(() => import("@/features/admin/PayoutApprovals"));
const StaffMyLeave = lazy(() => import("@/features/subadmin/MyLeave"));
const AdminStaffLeave = lazy(() => import("@/features/admin/StaffLeave"));
const StaffMySalary = lazy(() => import("@/features/subadmin/MySalary"));
const AdminStaffPayroll = lazy(() => import("@/features/admin/StaffPayroll"));
const ParentSupport = lazy(() => import("@/features/parent/Support"));
const ParentReferrals = lazy(() => import("@/features/parent/Referrals"));
const ParentProgress = lazy(() => import("@/features/parent/Progress"));
const Curriculum = lazy(() => import("@/features/shared/Curriculum"));
const AdminBulkEmail = lazy(() => import("@/features/admin/BulkEmail"));
const AdminBulkEmailHistory = lazy(() => import("@/features/admin/BulkEmailHistory"));
const AdminEmailTemplates = lazy(() => import("@/features/admin/EmailTemplates"));
const AdminProgressReports = lazy(() => import("@/features/admin/ProgressReports"));
const AdminChatbot = lazy(() => import("@/features/admin/ChatbotAdmin"));
const AdminEnrollments = lazy(() => import("@/features/admin/Enrollments"));
const AdminWhatsAppBot = lazy(() => import("@/features/admin/WhatsAppBot"));
const AdminWhatsAppCampaigns = lazy(() => import("@/features/admin/WhatsAppCampaigns"));
const AdminWhatsAppLog = lazy(() => import("@/features/admin/WhatsAppLog"));
const AdminWhatsAppTemplates = lazy(() => import("@/features/admin/WhatsAppTemplatesPage"));
const StudentRecords = lazy(() => import("@/features/admission/StudentRecords"));
const ParentDocuments = lazy(() => import("@/features/parent/Documents"));
const Exams = lazy(() => import("@/features/academics/Exams"));
const Certificates = lazy(() => import("@/features/academics/Certificates"));
const LessonPlans = lazy(() => import("@/features/academics/LessonPlans"));
const ParentResults = lazy(() => import("@/features/parent/Results"));
const VerifyCertificate = lazy(() => import("@/features/public/VerifyCertificate"));
const TeacherForm = lazy(() => import("@/features/public/TeacherForm"));
const DeleteAccountRequest = lazy(() => import("@/features/public/DeleteAccountRequest"));
const DeleteAccount = lazy(() => import("@/features/shared/DeleteAccount"));
const DeletionRequests = lazy(() => import("@/features/admin/DeletionRequests"));
const Scholarships = lazy(() => import("@/features/admin/Scholarships"));
const OverdueQueue = lazy(() => import("@/features/admin/OverdueQueue"));
const Expenses = lazy(() => import("@/features/admin/Expenses"));
const StaffAttendance = lazy(() => import("@/features/admin/StaffAttendance"));
const MyAttendance = lazy(() => import("@/features/shared/MyAttendance"));
const BatchTransfers = lazy(() => import("@/features/admin/BatchTransfers"));
const Alumni = lazy(() => import("@/features/admin/Alumni"));
const LearningGames = lazy(() => import("@/features/games/LearningGames"));

// Screens shared by the admin and staff portals; the API enforces each person's permissions.
const staffFeatureRoutes = (canEdit: boolean) => (
  <>
    <Route path="student-records" element={<StudentRecords />} />
    <Route path="alumni" element={<Alumni />} />
    <Route path="deletion-requests" element={<DeletionRequests />} />
    <Route path="exams" element={<Exams canEdit={canEdit} canEditGrades={canEdit} />} />
    <Route path="certificates" element={<Certificates canIssue={canEdit} />} />
    <Route path="lesson-plans" element={<LessonPlans canEdit={false} />} />
    <Route path="batch-transfers" element={<BatchTransfers />} />
    <Route path="scholarships" element={<Scholarships />} />
    <Route path="overdue" element={<OverdueQueue />} />
    <Route path="expenses" element={<Expenses />} />
    <Route path="staff-attendance" element={<StaffAttendance />} />
    <Route path="my-attendance" element={<MyAttendance />} />
  </>
);
const AdminSearchUsers = lazy(() => import("@/features/admin/SearchUsers"));
const AdminStoreInquiries = lazy(() => import("@/features/admin/StoreInquiries"));
const AdminMarketing = lazy(() => import("@/features/admin/marketing/Marketing"));
const AdminLeave = lazy(() => import("@/features/admin/Leave"));
const AdminAvailability = lazy(() => import("@/features/admin/Availability"));
const AdminSettings = lazy(() => import("@/features/admin/Settings"));
const AdminMonitoring = lazy(() => import("@/features/admin/Monitoring"));
const AdminNetworkAlerts = lazy(() => import("@/features/admin/NetworkAlerts"));
const AdminServerDetail = lazy(() => import("@/features/admin/ServerDetail"));
const AdminClassSessionLogs = lazy(() => import("@/features/admin/ClassSessionLogs"));

const ItAdminDashboard = lazy(() => import("@/features/itadmin/Dashboard"));

const TeacherDashboard = lazy(() => import("@/features/teacher/Dashboard"));
const TeacherMyClasses = lazy(() => import("@/features/teacher/MyClasses"));
const TeacherStudents = lazy(() => import("@/features/teacher/Students"));
const TeacherAttendance = lazy(() => import("@/features/teacher/Attendance"));
const TeacherDemoFeedback = lazy(() => import("@/features/teacher/DemoFeedback"));
const TeacherLeave = lazy(() => import("@/features/teacher/Leave"));
const TeacherPayout = lazy(() => import("@/features/teacher/Payout"));
const TeacherResources = lazy(() => import("@/features/teacher/Resources"));
const TeacherRecordings = lazy(() => import("@/features/teacher/Recordings"));
const TeacherDoubts = lazy(() => import("@/features/teacher/TeacherDoubts"));

const ParentDashboard = lazy(() => import("@/features/parent/Dashboard"));
const ParentEnrollment = lazy(() => import("@/features/parent/Enrollment"));
const ParentSchedule = lazy(() => import("@/features/parent/Schedule"));
const ParentResources = lazy(() => import("@/features/parent/Resources"));
const ParentRecordings = lazy(() => import("@/features/parent/Recordings"));
const ParentBilling = lazy(() => import("@/features/parent/Billing"));
const ParentNotifications = lazy(() => import("@/features/parent/Notifications"));
const ParentAddChild = lazy(() => import("@/features/parent/AddChild"));

const ClassLinkGate = lazy(() => import("@/features/classroom/ClassLinkGate"));
const LiveClassroom = lazy(() => import("@/features/classroom/LiveClassroom"));
const StaffLiveClassroom = lazy(() => import("@/features/classroom/StaffLiveClassroom"));
const PersonalMeetingRoom = lazy(() => import("@/features/classroom/PersonalMeetingRoom"));
const RecordingObserver = lazy(() => import("@/features/classroom/RecordingObserver"));
const GuestJoin = lazy(() => import("@/features/public/GuestJoin"));
const ViewAsHandoff = lazy(() => import("@/features/public/ViewAsHandoff"));
const PersonalRoomGuestJoin = lazy(() => import("@/features/public/PersonalRoomGuestJoin"));

const SubAdminDashboard = lazy(() => import("@/features/subadmin/Dashboard"));
const SubAdminPermissions = lazy(() => import("@/features/subadmin/Permissions"));
const SubAdminIntegrations = lazy(() => import("@/features/subadmin/Integrations"));
const SubAdminClassSessionLogs = lazy(() => import("@/features/subadmin/ClassSessionLogs"));
const SubAdminBatches = lazy(() => import("@/features/subadmin/Batches"));
const SubAdminSessions = lazy(() => import("@/features/subadmin/Sessions"));
const SubAdminPayouts = lazy(() => import("@/features/subadmin/Payouts"));
const SubAdminCourses = lazy(() => import("@/features/subadmin/Courses"));
const SubAdminDepartments = lazy(() => import("@/features/subadmin/Departments"));
const SubAdminQuizQuestions = lazy(() => import("@/features/subadmin/QuizQuestions"));
const SubAdminActivityBank = lazy(() => import("@/features/subadmin/ActivityBank"));
const SubAdminPackages = lazy(() => import("@/features/subadmin/Packages"));
const SubAdminBilling = lazy(() => import("@/features/subadmin/Billing"));
const SubAdminEnrollments = lazy(() => import("@/features/subadmin/Enrollments"));
const SubAdminFeeSuspension = lazy(() => import("@/features/subadmin/FeeSuspension"));
const SubAdminPaymentMapping = lazy(() => import("@/features/subadmin/PaymentMapping"));
const SubAdminUsers = lazy(() => import("@/features/subadmin/Users"));
const SubAdminReports = lazy(() => import("@/features/subadmin/Reports"));
const SubAdminAuditLog = lazy(() => import("@/features/subadmin/AuditLog"));
const SubAdminBulkEmail = lazy(() => import("@/features/subadmin/BulkEmail"));
const SubAdminEmailTemplates = lazy(() => import("@/features/subadmin/EmailTemplates"));
const SubAdminChatbot = lazy(() => import("@/features/subadmin/ChatbotAdmin"));
const SubAdminProgressReports = lazy(() => import("@/features/subadmin/ProgressReports"));
const SubAdminStoreInquiries = lazy(() => import("@/features/subadmin/StoreInquiries"));

const AdmissionDashboard = lazy(() => import("@/features/admission/Dashboard"));
const AdmissionDemoScheduling = lazy(() => import("@/features/admission/DemoScheduling"));
const AdmissionDemoTeacherAssignment = lazy(() => import("@/features/admission/DemoTeacherAssignment"));
const AdmissionDemoFeedback = lazy(() => import("@/features/admission/DemoFeedback"));
const AdmissionLeads = lazy(() => import("@/features/admission/Leads"));
const AdmissionPayments = lazy(() => import("@/features/admission/Payments"));
const AdmissionConversion = lazy(() => import("@/features/admission/Conversion"));
const AdmissionReports = lazy(() => import("@/features/admission/Reports"));

const CoordinatorDashboard = lazy(() => import("@/features/coordinator/Dashboard"));
const CoordinatorCalendar = lazy(() => import("@/features/coordinator/Calendar"));
const CoordinatorAvailability = lazy(() => import("@/features/coordinator/Availability"));

const ManagementDashboard = lazy(() => import("@/features/management/Dashboard"));
const ManagementRevenue = lazy(() => import("@/features/management/Revenue"));
const ManagementPerformance = lazy(() => import("@/features/management/Performance"));
const ManagementReports = lazy(() => import("@/features/management/Reports"));

const StudentDashboard = lazy(() => import("@/features/student/Dashboard"));

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <Logo showWordmark={false} imgClassName="h-12 w-12 animate-pulse" />
        <div className="h-1 w-32 overflow-hidden rounded-full bg-muted">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-primary" />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <TooltipProvider delayDuration={200}>
      <BrowserRouter>
        <AppErrorBoundary>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<MarketingHome />} />
            <Route path="/courses" element={<SiteCourses />} />
            <Route path="/gallery" element={<SiteGallery />} />
            <Route path="/about" element={<SiteAbout />} />
            <Route path="/blog" element={<SiteBlog />} />
            <Route path="/blog/:slug" element={<SiteArticle />} />
            <Route path="/contact" element={<SiteContact />} />
            <Route path="/enroll" element={<SiteEnroll />} />
            <Route path="/terms-conditions" element={<SiteTermsConditions />} />
            <Route path="/privacy-policy" element={<SitePrivacyPolicy />} />
            <Route path="/teacher-form/:token" element={<TeacherForm />} />
            <Route path="/delete-account" element={<DeleteAccountRequest />} />
            <Route path="/store" element={<Store />} />
            <Route path="/login" element={<Login />} />
            <Route path="/portal-select" element={<PortalSelect />} />
            <Route path="/forgot-pin" element={<ForgotPin />} />
            {/* Legacy path, kept as a redirect for old bookmarks/links. */}
            <Route path="/forgot-password" element={<Navigate to="/forgot-pin" replace />} />
            <Route path="/reset-pin" element={<ResetPin />} />
            {/* Anonymous payment page behind an admission counsellor's payment link (T&C first). */}
            <Route path="/pay/:token" element={<AdmissionPayment />} />
            {/* Full Terms & Conditions and Refund Policy, linked from every payment screen. */}
            <Route path="/terms" element={<Terms />} />
            <Route path="/verify-certificate" element={<VerifyCertificate />} />
            <Route path="/verify-certificate/:code" element={<VerifyCertificate />} />

            {/* Immersive, full-screen classroom — rendered outside the portal shell */}
            {/* Admin-team monitor view of a live class (Join Class from Sessions/Calendar) — the
                embedded classroom instead of a raw Jitsi tab; see StaffLiveClassroom.tsx. */}
            <Route
              path="/staff/live/:sessionId"
              element={
                <RequireAuth role="admin" also={["subadmin", "management", "coordinator", "admission", "itadmin", "executive"]}>
                  <ClassLinkGate home="/">
                    <StaffLiveClassroom />
                  </ClassLinkGate>
                </RequireAuth>
              }
            />
            <Route
              path="/teacher/live/:sessionId"
              element={
                <RequireAuth role="teacher">
                  <ClassLinkGate home="/teacher">
                    <LiveClassroom mode="teacher" />
                  </ClassLinkGate>
                </RequireAuth>
              }
            />
            <Route
              path="/parent/live/:sessionId"
              element={
                // also={["student"]}: the Student Experience dashboard's own "Join Class" CTA
                // links here directly (it's the same kid-facing classroom, just reached via the
                // /student preview instead of the parent portal) — without this a student-role
                // session got silently bounced back to /student instead of joining.
                <RequireAuth role="parent" also={["student"]}>
                  <ClassLinkGate home="/parent">
                    <LiveClassroom mode="student" />
                  </ClassLinkGate>
                </RequireAuth>
              }
            />
            {/* Loaded only by Jibri's own headless Chrome (proxied here by nginx on the Jitsi
                server — see docs/JITSI_ARCHITECTURE.md's recording-observer section), never by
                a real signed-in user — deliberately outside RequireAuth, which would otherwise
                bounce Jibri's anonymous session to /login. */}
            <Route path="/recording/observer/:roomName" element={<RecordingObserver />} />
            {/* "Copy Guest Link" bridge page (RM/Admin/Coordinator Sessions and Calendar
                screens) — a caretaker opening a copied link never logs in, so this has to sit
                outside RequireAuth the same way the Jibri route above does; see GuestJoin.tsx's
                own doc comment for why it hands off to raw Jitsi rather than the in-app classroom. */}
            <Route path="/guest-join" element={<GuestJoin />} />
            {/* The new tab a Relationship Manager's "View as parent" opens (lib/viewAs.ts) —
                it receives its read-only session from the opener, so no login here either. */}
            <Route path="/view-as" element={<ViewAsHandoff />} />
            {/* A Personal Meeting Room's invite link (UsersController.MyMeetingRoomShortLink) --
                same reasoning as /guest-join just above: a caretaker/guest opening a shared link
                never logs in, so this sits outside RequireAuth too. */}
            <Route path="/join/personal/:ownerId" element={<PersonalRoomGuestJoin />} />
            <Route
              path="/meet/personal"
              element={
                // Every role the "My meeting link" / Start button (PersonalMeetingButton)
                // actually appears on — staff (and teachers, for an ad-hoc parent chat
                // outside a scheduled class) who need an on-demand video room. Parent/
                // Student stay off this list — they only ever join a real scheduled class.
                <RequireAuth role="admin" also={["subadmin", "management", "coordinator", "admission", "teacher"]}>
                  <PersonalMeetingRoom />
                </RequireAuth>
              }
            />

            <Route path="/admin" element={<RequireAuth role="admin"><AppShell role="admin"><Outlet /></AppShell></RequireAuth>}>
              {staffFeatureRoutes(true)}
              <Route path="whatsapp-bot" element={<AdminWhatsAppBot />} />
              <Route path="whatsapp-campaigns" element={<AdminWhatsAppCampaigns />} />
              <Route path="whatsapp-log" element={<AdminWhatsAppLog />} />
              <Route path="whatsapp-templates" element={<AdminWhatsAppTemplates />} />
              <Route index element={<AdminDashboard />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="permissions" element={<AdminPermissions />} />
              <Route path="courses" element={<AdminCourses />} />
              <Route path="departments" element={<AdminDepartments />} />
              <Route path="quiz-bank" element={<AdminQuizQuestions />} />
              <Route path="activity-bank" element={<AdminActivityBank />} />
              <Route path="batches" element={<AdminBatches />} />
              <Route path="calendar" element={<AdminAcademicCalendar />} />
              <Route path="sessions" element={<AdminSessions />} />
              <Route path="recordings" element={<AdminRecordings />} />
              <Route path="resources" element={<AdminResources />} />
              <Route path="billing" element={<AdminBilling />} />
              <Route path="packages" element={<AdminPackages />} />
              <Route path="payment-mapping" element={<AdminPaymentMapping />} />
              <Route path="payouts" element={<AdminPayouts />} />
              <Route path="payout-approvals" element={<PayoutApprovals />} />
              <Route path="fee-suspension" element={<AdminFeeSuspension />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="bulk-email" element={<AdminBulkEmail />} />
              <Route path="bulk-email/history" element={<AdminBulkEmailHistory />} />
              <Route path="email-templates" element={<AdminEmailTemplates />} />
              <Route path="progress-reports" element={<AdminProgressReports />} />
              <Route path="chatbot" element={<AdminChatbot />} />
              <Route path="enrollments" element={<AdminEnrollments />} />
              <Route path="leads" element={<AdmissionLeads />} />
              <Route path="demo-scheduling" element={<AdmissionDemoScheduling />} />
              <Route path="demo-teacher-assignment" element={<AdmissionDemoTeacherAssignment />} />
              <Route path="demo-teacher-assignment/:bookingId" element={<AdmissionDemoTeacherAssignment />} />
              <Route path="search-users" element={<AdminSearchUsers />} />
              <Route path="store-inquiries" element={<AdminStoreInquiries />} />
              <Route path="marketing/:view?" element={<AdminMarketing />} />
              <Route path="curriculum" element={<Curriculum canEditLevels />} />
              <Route path="parent-feedback" element={<ParentFeedbackReport />} />
              <Route path="support-tickets" element={<SupportTicketsQueue />} />
              <Route path="leave" element={<AdminLeave />} />
              <Route path="staff-leave" element={<AdminStaffLeave />} />
              <Route path="my-leave" element={<StaffMyLeave approverLabel="Management" />} />
              <Route path="my-salary" element={<StaffMySalary />} />
              <Route path="staff-payroll" element={<AdminStaffPayroll />} />
              <Route path="availability" element={<AdminAvailability />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="monitoring" element={<AdminMonitoring />} />
              <Route path="monitoring/network-alerts" element={<AdminNetworkAlerts />} />
              <Route path="monitoring/:serverName" element={<AdminServerDetail />} />
              <Route path="class-logs" element={<AdminClassSessionLogs />} />
            </Route>

            {/* IT Admin: a Sub Admin persona (RoleDefinition.DefaultRoute = "/itadmin"), not a
                separate backend role — reuses every one of the Admin portal's own page
                components (same idiom as /coordinator, /admission, /management below), so
                whatever modules the role is granted determines what actually shows, same as
                any other delegated portal. Only the index route differs — a distinct "Overall
                Dashboard" instead of AdminDashboard. */}
            <Route path="/itadmin" element={<RequireAuth role="itadmin"><AppShell role="itadmin"><Outlet /></AppShell></RequireAuth>}>
              {staffFeatureRoutes(true)}
              <Route index element={<ItAdminDashboard />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="permissions" element={<AdminPermissions />} />
              <Route path="courses" element={<AdminCourses />} />
              <Route path="departments" element={<AdminDepartments />} />
              <Route path="quiz-bank" element={<AdminQuizQuestions />} />
              <Route path="activity-bank" element={<AdminActivityBank />} />
              <Route path="batches" element={<AdminBatches />} />
              <Route path="calendar" element={<AdminAcademicCalendar />} />
              <Route path="sessions" element={<AdminSessions />} />
              <Route path="recordings" element={<AdminRecordings />} />
              <Route path="resources" element={<AdminResources />} />
              <Route path="billing" element={<AdminBilling />} />
              <Route path="packages" element={<AdminPackages />} />
              <Route path="payment-mapping" element={<AdminPaymentMapping />} />
              <Route path="payouts" element={<AdminPayouts />} />
              <Route path="payout-approvals" element={<PayoutApprovals />} />
              <Route path="fee-suspension" element={<AdminFeeSuspension />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="bulk-email" element={<AdminBulkEmail />} />
              <Route path="bulk-email/history" element={<AdminBulkEmailHistory />} />
              <Route path="email-templates" element={<AdminEmailTemplates />} />
              <Route path="progress-reports" element={<AdminProgressReports />} />
              <Route path="chatbot" element={<AdminChatbot />} />
              <Route path="enrollments" element={<AdminEnrollments />} />
              <Route path="search-users" element={<AdminSearchUsers />} />
              <Route path="store-inquiries" element={<AdminStoreInquiries />} />
              <Route path="parent-feedback" element={<ParentFeedbackReport />} />
              <Route path="support-tickets" element={<SupportTicketsQueue />} />
              <Route path="leave" element={<AdminLeave />} />
              <Route path="availability" element={<AdminAvailability />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="monitoring" element={<AdminMonitoring />} />
              <Route path="monitoring/network-alerts" element={<AdminNetworkAlerts />} />
              <Route path="monitoring/:serverName" element={<AdminServerDetail />} />
              <Route path="class-logs" element={<AdminClassSessionLogs />} />
            </Route>

            {/* Founder Dashboard ("executive"): a Sub Admin persona (RoleDefinition
                "admin-management", DefaultRoute = "/executive") — Founder = Management Dashboard +
                Admin Dashboard on one login, renamed from "Admin & Management" 2026-09-22.
                /admin and /management stay live (existing staff on those aren't moved), but the
                Founder never needs to switch between them: this mounts every Admin page plus the
                Management pages, with a single merged FounderDashboard landing page instead of two
                separate dashboards. The sidebar (DB menu rows gated by module) decides what
                actually shows, so narrowing it is a Roles & Permissions edit. */}
            <Route path="/executive" element={<RequireAuth role="executive"><AppShell role="executive"><Outlet /></AppShell></RequireAuth>}>
              {staffFeatureRoutes(true)}
              <Route index element={<FounderDashboard />} />
              {/* "/executive/overview" (ManagementDashboard) merged into the index page above
                  2026-09-22 — redirect rather than 404 for anyone with the old link bookmarked. */}
              <Route path="overview" element={<Navigate to="/executive" replace />} />
              <Route path="revenue" element={<ManagementRevenue />} />
              <Route path="performance" element={<ManagementPerformance />} />
              <Route path="management-reports" element={<ManagementReports />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="permissions" element={<AdminPermissions />} />
              <Route path="courses" element={<AdminCourses />} />
              <Route path="departments" element={<AdminDepartments />} />
              <Route path="quiz-bank" element={<AdminQuizQuestions />} />
              <Route path="activity-bank" element={<AdminActivityBank />} />
              <Route path="batches" element={<AdminBatches />} />
              <Route path="calendar" element={<AdminAcademicCalendar />} />
              <Route path="sessions" element={<AdminSessions />} />
              <Route path="recordings" element={<AdminRecordings />} />
              <Route path="resources" element={<AdminResources />} />
              <Route path="billing" element={<AdminBilling />} />
              <Route path="packages" element={<AdminPackages />} />
              <Route path="payment-mapping" element={<AdminPaymentMapping />} />
              <Route path="payouts" element={<AdminPayouts />} />
              <Route path="payout-approvals" element={<PayoutApprovals />} />
              <Route path="fee-suspension" element={<AdminFeeSuspension />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="bulk-email" element={<AdminBulkEmail />} />
              <Route path="bulk-email/history" element={<AdminBulkEmailHistory />} />
              <Route path="email-templates" element={<AdminEmailTemplates />} />
              <Route path="progress-reports" element={<AdminProgressReports />} />
              <Route path="chatbot" element={<AdminChatbot />} />
              <Route path="enrollments" element={<AdminEnrollments />} />
              <Route path="search-users" element={<AdminSearchUsers />} />
              <Route path="store-inquiries" element={<AdminStoreInquiries />} />
              <Route path="parent-feedback" element={<ParentFeedbackReport />} />
              <Route path="support-tickets" element={<SupportTicketsQueue />} />
              <Route path="leave" element={<AdminLeave />} />
              <Route path="staff-leave" element={<AdminStaffLeave />} />
              <Route path="my-leave" element={<StaffMyLeave approverLabel="Management" />} />
              <Route path="my-salary" element={<StaffMySalary />} />
              <Route path="staff-payroll" element={<AdminStaffPayroll />} />
              <Route path="availability" element={<AdminAvailability />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="monitoring" element={<AdminMonitoring />} />
              <Route path="monitoring/network-alerts" element={<AdminNetworkAlerts />} />
              <Route path="monitoring/:serverName" element={<AdminServerDetail />} />
              <Route path="class-logs" element={<AdminClassSessionLogs />} />
            </Route>

            <Route path="/teacher" element={<RequireAuth role="teacher"><AppShell role="teacher"><Outlet /></AppShell></RequireAuth>}>
              <Route path="delete-account" element={<DeleteAccount kind="teacher" />} />
              <Route path="exams" element={<Exams canEdit />} />
              <Route path="lesson-plans" element={<LessonPlans canEdit />} />
              <Route path="my-attendance" element={<MyAttendance />} />
              <Route index element={<TeacherDashboard />} />
              <Route path="curriculum" element={<Curriculum canEditLevels={false} />} />
              <Route path="classes" element={<TeacherMyClasses />} />
              <Route path="students" element={<TeacherStudents />} />
              <Route path="attendance" element={<TeacherAttendance />} />
              <Route path="recordings" element={<TeacherRecordings />} />
              <Route path="demo-feedback" element={<TeacherDemoFeedback />} />
              <Route path="doubts" element={<TeacherDoubts />} />
              <Route path="leave" element={<TeacherLeave />} />
              <Route path="payout" element={<TeacherPayout />} />
              <Route path="resources" element={<TeacherResources />} />
            </Route>

            <Route path="/parent" element={<RequireAuth role="parent"><AppShell role="parent"><Outlet /></AppShell></RequireAuth>}>
              <Route path="results" element={<ParentResults />} />
              <Route path="documents" element={<ParentDocuments />} />
              <Route path="delete-account" element={<DeleteAccount kind="parent" />} />
              <Route path="games" element={<LearningGames />} />
              <Route index element={<ParentDashboard />} />
              <Route path="enrollment" element={<ParentEnrollment />} />
              <Route path="schedule" element={<ParentSchedule />} />
              <Route path="resources" element={<ParentResources />} />
              <Route path="recordings" element={<ParentRecordings />} />
              <Route path="billing" element={<ParentBilling />} />
              <Route path="notifications" element={<ParentNotifications />} />
              <Route path="support" element={<ParentSupport />} />
              <Route path="referrals" element={<ParentReferrals />} />
              <Route path="progress" element={<ParentProgress />} />
              <Route path="add-child" element={<ParentAddChild />} />
            </Route>

            {/* Subadmin/Admission/Coordinator/Management are one shared pool of pages, not 4
                separate apps — every one of these accounts is UserRole.SubAdmin on the
                backend; which RoleDefinition it's assigned only decides which of these 4 URL
                prefixes it lands on and which modules it's granted. Every non-dashboard page
                below is mounted under all 4 portals (reusing the exact same component, not a
                duplicate) so any Sub Admin-type role can reach any of them; whether one
                actually shows in a given account's sidebar is entirely a Menu Manager +
                module-grant decision (already fully dynamic), not a routing one. Each portal
                keeps its own bespoke index Dashboard and its own bespoke "reports" page
                (distinct content per persona, not interchangeable) — see App.tsx's own
                Dashboard/Reports imports above for why those aren't cross-mounted too. */}
            <Route path="/subadmin" element={<RequireAuth role="subadmin"><AppShell role="subadmin"><Outlet /></AppShell></RequireAuth>}>
              {staffFeatureRoutes(true)}
              <Route index element={<SubAdminDashboard />} />
              <Route path="recordings" element={<AdminRecordings />} />
              <Route path="permissions" element={<SubAdminPermissions />} />
              <Route path="integrations" element={<SubAdminIntegrations />} />
              <Route path="class-logs" element={<SubAdminClassSessionLogs />} />
              <Route path="batches" element={<SubAdminBatches />} />
              <Route path="sessions" element={<SubAdminSessions />} />
              <Route path="my-leave" element={<StaffMyLeave />} />
              <Route path="leave" element={<AdminLeave />} />
              <Route path="my-salary" element={<StaffMySalary />} />
              <Route path="payouts" element={<SubAdminPayouts />} />
              <Route path="billing" element={<SubAdminBilling />} />
              <Route path="enrollments" element={<SubAdminEnrollments />} />
              <Route path="fee-suspension" element={<SubAdminFeeSuspension />} />
              <Route path="payment-mapping" element={<SubAdminPaymentMapping />} />
              <Route path="courses" element={<SubAdminCourses />} />
              <Route path="departments" element={<SubAdminDepartments />} />
              <Route path="quiz-bank" element={<SubAdminQuizQuestions />} />
              <Route path="activity-bank" element={<SubAdminActivityBank />} />
              <Route path="resources" element={<AdminResources />} />
              <Route path="packages" element={<SubAdminPackages />} />
              <Route path="users" element={<SubAdminUsers />} />
              <Route path="support-tickets" element={<SupportTicketsQueue />} />
              <Route path="reports" element={<SubAdminReports />} />
              <Route path="audit-log" element={<SubAdminAuditLog />} />
              <Route path="bulk-email" element={<SubAdminBulkEmail />} />
              <Route path="email-templates" element={<SubAdminEmailTemplates />} />
              <Route path="chatbot" element={<SubAdminChatbot />} />
              <Route path="progress-reports" element={<SubAdminProgressReports />} />
              <Route path="search-users" element={<AdminSearchUsers />} />
              <Route path="store-inquiries" element={<SubAdminStoreInquiries />} />
              <Route path="calendar" element={<CoordinatorCalendar />} />
              <Route path="availability" element={<CoordinatorAvailability />} />
              <Route path="demo-scheduling" element={<AdmissionDemoScheduling />} />
              <Route path="demo-teacher-assignment" element={<AdmissionDemoTeacherAssignment />} />
              <Route path="demo-teacher-assignment/:bookingId" element={<AdmissionDemoTeacherAssignment />} />
              <Route path="demo-feedback" element={<AdmissionDemoFeedback />} />
              <Route path="leads" element={<AdmissionLeads />} />
              <Route path="payments" element={<AdmissionPayments />} />
              <Route path="conversion" element={<AdmissionConversion />} />
              <Route path="revenue" element={<ManagementRevenue />} />
              <Route path="performance" element={<ManagementPerformance />} />
            </Route>

            <Route path="/admission" element={<RequireAuth role="admission"><AppShell role="admission"><Outlet /></AppShell></RequireAuth>}>
              {staffFeatureRoutes(true)}
              <Route index element={<AdmissionDashboard />} />
              <Route path="recordings" element={<AdminRecordings />} />
              <Route path="demo-scheduling" element={<AdmissionDemoScheduling />} />
              <Route path="demo-teacher-assignment" element={<AdmissionDemoTeacherAssignment />} />
              <Route path="demo-teacher-assignment/:bookingId" element={<AdmissionDemoTeacherAssignment />} />
              <Route path="demo-feedback" element={<AdmissionDemoFeedback />} />
              <Route path="leads" element={<AdmissionLeads />} />
              <Route path="payments" element={<AdmissionPayments />} />
              <Route path="conversion" element={<AdmissionConversion />} />
              <Route path="reports" element={<AdmissionReports />} />
              <Route path="parent-feedback" element={<ParentFeedbackReport />} />
              <Route path="calendar" element={<CoordinatorCalendar />} />
              <Route path="availability" element={<CoordinatorAvailability />} />
              <Route path="permissions" element={<SubAdminPermissions />} />
              <Route path="integrations" element={<SubAdminIntegrations />} />
              <Route path="class-logs" element={<SubAdminClassSessionLogs />} />
              <Route path="batches" element={<SubAdminBatches />} />
              <Route path="sessions" element={<SubAdminSessions />} />
              <Route path="my-leave" element={<StaffMyLeave />} />
              <Route path="leave" element={<AdminLeave />} />
              <Route path="my-salary" element={<StaffMySalary />} />
              <Route path="payouts" element={<SubAdminPayouts />} />
              <Route path="billing" element={<SubAdminBilling />} />
              <Route path="enrollments" element={<SubAdminEnrollments />} />
              <Route path="fee-suspension" element={<SubAdminFeeSuspension />} />
              <Route path="payment-mapping" element={<SubAdminPaymentMapping />} />
              <Route path="courses" element={<SubAdminCourses />} />
              <Route path="departments" element={<SubAdminDepartments />} />
              <Route path="quiz-bank" element={<SubAdminQuizQuestions />} />
              <Route path="activity-bank" element={<SubAdminActivityBank />} />
              <Route path="resources" element={<AdminResources />} />
              <Route path="packages" element={<SubAdminPackages />} />
              <Route path="users" element={<SubAdminUsers />} />
              <Route path="audit-log" element={<SubAdminAuditLog />} />
              <Route path="support-tickets" element={<SupportTicketsQueue />} />
              <Route path="bulk-email" element={<SubAdminBulkEmail />} />
              <Route path="email-templates" element={<SubAdminEmailTemplates />} />
              <Route path="chatbot" element={<SubAdminChatbot />} />
              <Route path="progress-reports" element={<SubAdminProgressReports />} />
              <Route path="search-users" element={<AdminSearchUsers />} />
              <Route path="store-inquiries" element={<SubAdminStoreInquiries />} />
              <Route path="revenue" element={<ManagementRevenue />} />
              <Route path="performance" element={<ManagementPerformance />} />
            </Route>

            <Route path="/coordinator" element={<RequireAuth role="coordinator"><AppShell role="coordinator"><Outlet /></AppShell></RequireAuth>}>
              {staffFeatureRoutes(false)}
              <Route index element={<CoordinatorDashboard />} />
              <Route path="recordings" element={<AdminRecordings />} />
              <Route path="calendar" element={<CoordinatorCalendar />} />
              <Route path="availability" element={<CoordinatorAvailability />} />
              <Route path="permissions" element={<SubAdminPermissions />} />
              <Route path="integrations" element={<SubAdminIntegrations />} />
              <Route path="class-logs" element={<SubAdminClassSessionLogs />} />
              <Route path="batches" element={<SubAdminBatches />} />
              <Route path="sessions" element={<SubAdminSessions />} />
              <Route path="my-leave" element={<StaffMyLeave />} />
              <Route path="leave" element={<AdminLeave />} />
              <Route path="my-salary" element={<StaffMySalary />} />
              <Route path="payouts" element={<SubAdminPayouts />} />
              <Route path="billing" element={<SubAdminBilling />} />
              <Route path="enrollments" element={<SubAdminEnrollments />} />
              <Route path="fee-suspension" element={<SubAdminFeeSuspension />} />
              <Route path="payment-mapping" element={<SubAdminPaymentMapping />} />
              <Route path="courses" element={<SubAdminCourses />} />
              <Route path="departments" element={<SubAdminDepartments />} />
              <Route path="quiz-bank" element={<SubAdminQuizQuestions />} />
              <Route path="activity-bank" element={<SubAdminActivityBank />} />
              <Route path="resources" element={<AdminResources />} />
              <Route path="packages" element={<SubAdminPackages />} />
              <Route path="users" element={<SubAdminUsers />} />
              <Route path="audit-log" element={<SubAdminAuditLog />} />
              <Route path="support-tickets" element={<SupportTicketsQueue />} />
              <Route path="reports" element={<SubAdminReports />} />
              <Route path="bulk-email" element={<SubAdminBulkEmail />} />
              <Route path="email-templates" element={<SubAdminEmailTemplates />} />
              <Route path="chatbot" element={<SubAdminChatbot />} />
              <Route path="progress-reports" element={<SubAdminProgressReports />} />
              <Route path="search-users" element={<AdminSearchUsers />} />
              <Route path="store-inquiries" element={<SubAdminStoreInquiries />} />
              <Route path="demo-scheduling" element={<AdmissionDemoScheduling />} />
              <Route path="demo-teacher-assignment" element={<AdmissionDemoTeacherAssignment />} />
              <Route path="demo-teacher-assignment/:bookingId" element={<AdmissionDemoTeacherAssignment />} />
              <Route path="demo-feedback" element={<AdmissionDemoFeedback />} />
              <Route path="leads" element={<AdmissionLeads />} />
              <Route path="payments" element={<AdmissionPayments />} />
              <Route path="conversion" element={<AdmissionConversion />} />
              <Route path="revenue" element={<ManagementRevenue />} />
              <Route path="performance" element={<ManagementPerformance />} />
            </Route>

            <Route path="/management" element={<RequireAuth role="management"><AppShell role="management"><Outlet /></AppShell></RequireAuth>}>
              {staffFeatureRoutes(true)}
              <Route index element={<ManagementDashboard />} />
              <Route path="recordings" element={<AdminRecordings />} />
              <Route path="revenue" element={<ManagementRevenue />} />
              <Route path="performance" element={<ManagementPerformance />} />
              <Route path="reports" element={<ManagementReports />} />
              <Route path="batches" element={<SubAdminBatches />} />
              <Route path="sessions" element={<SubAdminSessions />} />
              <Route path="my-leave" element={<StaffMyLeave />} />
              <Route path="leave" element={<AdminLeave />} />
              <Route path="my-salary" element={<StaffMySalary />} />
              <Route path="staff-payroll" element={<AdminStaffPayroll />} />
              <Route path="payout-approvals" element={<PayoutApprovals />} />
              <Route path="payouts" element={<SubAdminPayouts />} />
              <Route path="billing" element={<SubAdminBilling />} />
              <Route path="enrollments" element={<SubAdminEnrollments />} />
              <Route path="fee-suspension" element={<SubAdminFeeSuspension />} />
              <Route path="payment-mapping" element={<SubAdminPaymentMapping />} />
              <Route path="courses" element={<SubAdminCourses />} />
              <Route path="departments" element={<SubAdminDepartments />} />
              <Route path="quiz-bank" element={<SubAdminQuizQuestions />} />
              <Route path="activity-bank" element={<SubAdminActivityBank />} />
              <Route path="resources" element={<AdminResources />} />
              <Route path="packages" element={<SubAdminPackages />} />
              <Route path="users" element={<SubAdminUsers />} />
              <Route path="audit-log" element={<SubAdminAuditLog />} />
              <Route path="support-tickets" element={<SupportTicketsQueue />} />
              <Route path="bulk-email" element={<SubAdminBulkEmail />} />
              <Route path="email-templates" element={<SubAdminEmailTemplates />} />
              <Route path="chatbot" element={<SubAdminChatbot />} />
              <Route path="progress-reports" element={<SubAdminProgressReports />} />
              <Route path="search-users" element={<AdminSearchUsers />} />
              <Route path="store-inquiries" element={<SubAdminStoreInquiries />} />
              <Route path="permissions" element={<SubAdminPermissions />} />
              <Route path="integrations" element={<SubAdminIntegrations />} />
              <Route path="class-logs" element={<SubAdminClassSessionLogs />} />
              <Route path="calendar" element={<CoordinatorCalendar />} />
              <Route path="availability" element={<CoordinatorAvailability />} />
              <Route path="demo-scheduling" element={<AdmissionDemoScheduling />} />
              <Route path="demo-teacher-assignment" element={<AdmissionDemoTeacherAssignment />} />
              <Route path="demo-teacher-assignment/:bookingId" element={<AdmissionDemoTeacherAssignment />} />
              <Route path="demo-feedback" element={<AdmissionDemoFeedback />} />
              <Route path="leads" element={<AdmissionLeads />} />
              <Route path="payments" element={<AdmissionPayments />} />
              <Route path="conversion" element={<AdmissionConversion />} />
            </Route>

            {/* The student view doubles as the parent's "what my child sees" preview. */}
            <Route path="/student" element={<RequireAuth role="student" also={["parent"]}><AppShell role="student"><Outlet /></AppShell></RequireAuth>}>
              <Route path="results" element={<ParentResults />} />
              <Route path="games" element={<LearningGames />} />
              <Route index element={<StudentDashboard />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
        </AppErrorBoundary>
      </BrowserRouter>
      <Toaster />
      <ViewAsBanner />
    </TooltipProvider>
  );
}
