import { useMemo, useState } from "react";
import { getUserTimeZoneAbbreviation } from "@/lib/datetime";
import { sessionBelongsToChild } from "@/lib/sessionForChild";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowRight, CalendarClock, CheckCircle2, Clock3, Loader2, PlayCircle, Sparkles, TrendingUp, Video, Wallet, XCircle } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { KpiCard } from "@/components/KpiCard";
import { MultiChildSwitcher } from "@/components/MultiChildSwitcher";
import { ChildDetailsPrompt } from "@/components/ChildDetailsPrompt";
import { FeeStatusBadge, SessionStatusBadge, sessionStatusLabel } from "@/components/StatusBadge";
import { PayNowModal } from "@/components/PayNowModal";
import { paymentsHidden } from "@/lib/appShell";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { InlineAlert } from "@/components/InlineAlert";
import { ParentCancelClassButton } from "@/components/ParentCancelClassButton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSession } from "@/state/session";
import { getChildById } from "@/data/children";
import { getSessionsForChild } from "@/data/sessions";
import { getInvoicesForParent } from "@/data/invoices";
import { apiEnabled } from "@/lib/api";
import { useApiData } from "@/api/hooks";
import { toFrontendSession } from "@/api/sessions";
import { listCourseOptions } from "@/api/courses";
import {
  defaultParentScheduleWindow,
  getParentDashboard,
  getParentInvoices,
  getParentSchedule,
  listMyEnrollmentForms,
  type ApiEnrollmentForm,
  type ApiParentChildSummary,
  type ApiParentDashboard,
} from "@/api/parentPortal";
import { toFrontendInvoice } from "@/api/billing";
import { cn, formatCurrency, formatDate, formatTimeLabel, invoiceBalance } from "@/lib/utils";
import { CHART_PALETTE } from "@/lib/roles";
import type { Child, ClassSession, Invoice } from "@/types";
import { compareSessionAsc, compareSessionDesc, isJoinable, joinHint, minutesUntilStart } from "./utils";
import { parseAnswers, resubmitPath } from "./enrollmentPrefill";
import { formatSchedulePreference, readSchedulePreference } from "@/lib/schedulePreference";
import { useI18n } from "@/i18n";

const PARENT_ID = "p-1";

/** Maps a live API child summary onto the Child shape the dashboard renders. */
function apiChildToChild(summary: ApiParentChildSummary, enrolled: boolean, index: number): Child {
  return {
    id: summary.childId,
    parentId: "",
    name: summary.name,
    age: 0,
    grade: summary.academicLevel ?? "—",
    avatarColor: CHART_PALETTE[index % CHART_PALETTE.length],
    courseId: "",
    batchId: "",
    classesCompleted: summary.classesCompleted,
    classesRemaining: summary.classesRemaining,
    attendancePercent: summary.attendancePercent ?? undefined,
    feeStatus: summary.feeStatus,
    enrollmentComplete: enrolled,
  };
}

export default function ParentDashboard() {
  const { t } = useI18n();
  const { activeChildId, enrolledChildIds, userName, children: familyChildren, childrenError, reloadChildren } = useSession();
  const mockChild = getChildById(activeChildId);
  const [payOpen, setPayOpen] = useState(false);

  // Live overlay: the API's per-child summary and real schedule replace the mock numbers
  const { data: apiDash, loading: dashLoading, error: dashError, reload: reloadDash } = useApiData<ApiParentDashboard | null>(() => getParentDashboard(), null, null);
  const { data: apiSessions, loading: sessionsLoading, error: sessionsError, reload: reloadSchedule } = useApiData<ClassSession[]>(
    () => {
      const [from, to] = defaultParentScheduleWindow();
      return getParentSchedule(from, to).then((items) => items.map(toFrontendSession));
    },
    []
  );

  const usingApi = apiEnabled();

  // Enrollments the parent has submitted that the admin hasn't approved yet — shown
  // as pending students with their submitted answers, so a fresh submission is
  // immediately visible instead of the child silently "not existing" until approval.
  const { data: myForms, error: formsError, reload: reloadForms } = useApiData<ApiEnrollmentForm[]>(() => listMyEnrollmentForms(), []);
  const awaitingForms = useMemo(
    () => (usingApi ? myForms.filter((f) => f.status === "Submitted" || f.status === "Rejected") : []),
    [usingApi, myForms]
  );
  const { data: courseOptions } = useApiData(() => listCourseOptions(), []);

  const apiChildren = apiDash?.children ?? [];
  // The shared child switcher drives activeChildId; match the dashboard's child to it.
  const selectedApiChild = apiChildren.find((c) => c.childId === activeChildId) ?? apiChildren[0] ?? null;

  // In API mode the real children drive the dashboard; demo mode keeps the mock child.
  const child: Child | undefined = usingApi
    ? selectedApiChild
      ? apiChildToChild(selectedApiChild, apiDash?.enrollmentFormCompleted ?? false, apiChildren.indexOf(selectedApiChild))
      : undefined
    : mockChild;

  const sessions = useMemo(() => {
    if (!apiEnabled()) return child ? getSessionsForChild(child.id) : [];
    if (!child) return [];
    // Demo sessions aren't tied to a specific enrolled child yet (childIds is empty for
    // them) and stay visible regardless of which child is selected; regular batch
    // sessions are scoped to whichever of the parent's children are in that batch.
    // Demos: only under the child named on the booking (sessionBelongsToChild).
    return apiSessions.filter((s) => sessionBelongsToChild(s, child.id, familyChildren));
  }, [apiSessions, child, familyChildren]);

  const upcoming = useMemo(
    () =>
      sessions
        // "rescheduled" is the old, superseded record left behind by a reschedule — the
        // new session (status "scheduled") is the one that should actually show as upcoming.
        .filter((s) => ["scheduled", "demo"].includes(s.status))
        .filter((s) => minutesUntilStart(s) > -s.duration)
        .sort(compareSessionAsc)
        .slice(0, 4),
    [sessions]
  );

  const recent = useMemo(
    () =>
      sessions
        .filter((s) => ["completed", "cancelled", "noshow"].includes(s.status))
        .sort(compareSessionDesc)
        .slice(0, 5),
    [sessions]
  );

  // Real unpaid invoice drives the fee card / Pay Now in API mode; demo keeps the mock lookup.
  const { data: apiInvoices, loading: invoicesLoading, error: invoicesError, reload: reloadInvoices } = useApiData<Invoice[]>(
    () => getParentInvoices().then((items) => items.map(toFrontendInvoice)),
    []
  );
  // API mode used to take the first outstanding invoice on the whole account regardless
  // of which child is selected — with more than one child, the Fee Card could show (or
  // let a parent pay) a sibling's invoice while the actually-selected child's own
  // subscription/package amount never appeared at all. Scoped by childName here, same
  // as the demo branch below always did.
  const invoice = apiEnabled()
    ? child
      ? apiInvoices.find((i) => i.childId === child.id && i.status !== "paid" && i.status !== "cancelled")
      : undefined
    : child
      ? getInvoicesForParent(PARENT_ID).find((i) => i.childName === child.name && i.status !== "paid" && i.status !== "cancelled")
      : undefined;

  const firstName = userName !== "Guest" ? userName.split(" ")[0] : "there";

  if (!child) {
    if (usingApi && dashLoading) {
      return (
        <div>
          <PageHeader title={t("parent.title")} description={t("parent.description")} />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))}
          </div>
        </div>
      );
    }
    return (
      <div>
        <PageHeader title={t("parent.title")} description={t("parent.description")} />
        {usingApi && dashError ? (
          <ErrorState description={t("parent.loadError")} onRetry={reloadDash} />
        ) : awaitingForms.length > 0 ? (
          <PendingEnrollments forms={awaitingForms} courseOptions={courseOptions} />
        ) : usingApi && formsError ? (
          <ErrorState title="Couldn't load your enrollments" description={formsError} onRetry={reloadForms} />
        ) : (
          <EmptyState
            icon={Sparkles}
            title={t("parent.noChild")}
            description={t("parent.noChildDesc")}
            action={
              <Button asChild>
                <Link to="/parent/add-child">{t("parent.addChild")}</Link>
              </Button>
            }
          />
        )}
      </div>
    );
  }

  // The mandatory first-login enrollment form gates the dashboard (API flag when live)
  const isEnrolled = apiEnabled() && apiDash ? apiDash.enrollmentFormCompleted : enrolledChildIds.includes(child.id);

  return (
    <div>
      <PageHeader
        eyebrow={t("parent.title")}
        title={t("parent.welcomeBack", { name: firstName })}
        description={t("parent.howDoing", { name: child.name.split(" ")[0] })}
      />

      <MultiChildSwitcher />

      {childrenError && (
        <InlineAlert variant="warning" className="mt-4">
          Could not load the list of your children ({childrenError}).{" "}
          <button type="button" className="underline" onClick={reloadChildren}>
            Retry
          </button>
        </InlineAlert>
      )}

      {formsError && (
        <InlineAlert variant="warning" className="mt-4">
          Could not load your enrollment requests ({formsError}).{" "}
          <button type="button" className="underline" onClick={reloadForms}>
            Retry
          </button>
        </InlineAlert>
      )}

      {usingApi && isEnrolled && <ChildDetailsPrompt childId={child.id} childName={child.name} />}

      {awaitingForms.length > 0 && (
        <div className="mt-6">
          <PendingEnrollments forms={awaitingForms} courseOptions={courseOptions} />
        </div>
      )}

      <div className="mt-6">
        {!isEnrolled ? (
          <EnrollmentGate child={child} />
        ) : (
          <div className="flex flex-col gap-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard label={t("parent.classesCompleted")} value={String(child.classesCompleted)} icon={CheckCircle2} tone="success" loading={usingApi && dashLoading} />
              <KpiCard label={t("parent.classesRemaining")} value={String(child.classesRemaining)} icon={CalendarClock} tone="primary" loading={usingApi && dashLoading} />
              <AttendanceCard percent={child.attendancePercent} color={child.avatarColor} />
              {!paymentsHidden() && (
                <FeeCard child={child} invoice={invoice} invoiceLoading={invoicesLoading} invoiceError={invoicesError} onRetry={reloadInvoices} onPay={() => setPayOpen(true)} />
              )}
            </div>

            <div className="grid gap-6 lg:grid-cols-5">
              <Card className="min-w-0 lg:col-span-3">
                <CardHeader>
                  <CardTitle>{t("parent.upcoming")}</CardTitle>
                  <CardDescription>{t("parent.nextSessions", { name: child.name.split(" ")[0] })}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  {upcoming.length === 0 && sessionsLoading ? (
                    <Skeleton className="h-16 w-full rounded-lg" />
                  ) : upcoming.length === 0 && sessionsError ? (
                    <ErrorState title="Couldn't load classes" description={sessionsError} onRetry={reloadSchedule} />
                  ) : upcoming.length === 0 ? (
                    <EmptyState
                      icon={CalendarClock}
                      title={t("parent.noUpcoming")}
                      description={
                        apiEnabled() && sessions.length === 0
                          ? t("parent.noTimetable")
                          : t("parent.newSessions")
                      }
                    />
                  ) : (
                    upcoming.map((s) => <UpcomingRow key={s.id} session={s} onCancelled={reloadSchedule} />)
                  )}
                </CardContent>
              </Card>

              <Card className="min-w-0 lg:col-span-2">
                <CardHeader>
                  <CardTitle>{t("parent.recent")}</CardTitle>
                  <CardDescription>{t("parent.latest")}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  {recent.length === 0 && sessionsLoading ? (
                    <Skeleton className="h-16 w-full rounded-lg" />
                  ) : recent.length === 0 && sessionsError ? (
                    <ErrorState title="Couldn't load recent classes" description={sessionsError} onRetry={reloadSchedule} />
                  ) : recent.length === 0 ? (
                    <EmptyState icon={Clock3} title={t("parent.noActivity")} description={t("parent.noActivityDesc")} />
                  ) : (
                    recent.map((s) => <RecentRow key={s.id} session={s} />)
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>

      {invoice && (
        <PayNowModal
          open={payOpen}
          onOpenChange={setPayOpen}
          amount={invoiceBalance(invoice)}
          invoiceLabel={`${invoice.courseName} — ${child.name}`}
          invoiceId={invoice.apiId}
          currency={invoice.currency}
          onInitiated={reloadInvoices}
        />
      )}
    </div>
  );
}

function AttendanceCard({ percent, color }: { percent?: number; color: string }) {
  const { t } = useI18n();
  // Undefined = no completed, attendance-marked sessions yet — distinct from a real 0%.
  // Shown as a neutral "no data" state instead of guessing a tone/bar for a number that
  // doesn't exist yet (see ParentPortalService.GetDashboardAsync's own doc comment).
  if (percent === undefined) {
    return (
      <Card className="kpi-card p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-muted-foreground">{t("parent.attendance")}</p>
            <p className="mt-1.5 text-2xl font-bold tracking-tight text-foreground">—</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{t("parent.noClassesYet")}</p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl kpi-icon bg-muted text-muted-foreground">
            <TrendingUp className="h-5 w-5" />
          </span>
        </div>
      </Card>
    );
  }
  const tone = percent >= 90 ? "success" : percent >= 75 ? "warning" : "destructive";
  const toneClass =
    tone === "success" ? "kpi-icon" : tone === "warning" ? "kpi-icon-warning" : "kpi-icon-alert";
  // The bar only gets to use the child's own avatarColor when attendance is healthy
  // (matches the icon badge's "success" threshold) — once it dips into warning/destructive
  // territory, the fill should carry the same semantic tone as the badge instead of a
  // decorative color that hides the problem.
  const barColor = tone === "success" ? color : tone === "warning" ? "hsl(var(--warning))" : "hsl(var(--destructive))";
  return (
    <Card className="kpi-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{t("parent.attendance")}</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-foreground">{percent}%</p>
        </div>
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", toneClass)}>
          <TrendingUp className="h-5 w-5" />
        </span>
      </div>
      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${Math.min(100, percent)}%`, backgroundColor: barColor }}
        />
      </div>
    </Card>
  );
}

function FeeCard({
  child,
  invoice,
  invoiceLoading,
  invoiceError,
  onRetry,
  onPay,
}: {
  child: Child;
  invoice?: Invoice;
  invoiceLoading?: boolean;
  invoiceError?: string | null;
  onRetry: () => void;
  onPay: () => void;
}) {
  const { t } = useI18n();
  const needsAction = child.feeStatus === "due" || child.feeStatus === "overdue" || child.feeStatus === "suspended";
  // Overdue/suspended is a harder stop than a routine "due" — reuse the same red the
  // FeeStatusBadge already gives those two statuses instead of treating all three alike.
  const isSevere = child.feeStatus === "overdue" || child.feeStatus === "suspended";
  // The invoice backing "Pay Now" comes from a separate fetch than feeStatus — until it
  // resolves there's nothing to pay against yet, so the button stays disabled with a
  // loading label. If it's *finished* loading and still found nothing, that's a real
  // data mismatch (a fee marked due with no invoice behind it) worth surfacing instead of
  // just leaving a mysteriously dead, unlabeled button — see the fallback note below.
  const payDisabled = invoiceLoading || !invoice;
  const invoiceFailed = !invoiceLoading && !invoice && !!invoiceError;
  const invoiceMissing = !invoiceLoading && !invoice && !invoiceError;
  return (
    <Card
      className={cn(
        "p-5",
        // A fee that needs paying keeps its own warning colours.
        !needsAction && "kpi-card",
        needsAction && (isSevere ? "border-destructive/40 bg-destructive/[0.03]" : "border-warning/50 bg-warning/[0.06]")
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{t("parent.feeStatus")}</p>
          <div className="mt-2">
            <FeeStatusBadge status={child.feeStatus} />
          </div>
        </div>
        <span
          className={cn(
            "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
            !needsAction ? "kpi-icon" : isSevere ? "kpi-icon-alert" : "kpi-icon-warning"
          )}
        >
          <Wallet className="h-5 w-5" />
          {/* A quiet pulsing dot — the same "something needs your attention" affordance as a
              notification badge — so a fee due doesn't read as just another neutral stat
              tile among Classes Completed/Remaining/Attendance. */}
          {needsAction && (
            <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
              <span
                className={cn(
                  "absolute inline-flex h-full w-full animate-ping rounded-full opacity-75",
                  isSevere ? "bg-destructive" : "bg-warning"
                )}
              />
              <span className={cn("relative inline-flex h-2.5 w-2.5 rounded-full", isSevere ? "bg-destructive" : "bg-warning")} />
            </span>
          )}
        </span>
      </div>
      {invoiceFailed && (
        <p role="alert" className="mt-3 text-xs font-medium text-destructive">
          Couldn't load your invoices.{" "}
          <button type="button" className="underline" onClick={onRetry}>
            Retry
          </button>
        </p>
      )}
      {needsAction ? (
        <>
          <Button
            size="sm"
            className="mt-4 w-full !bg-brand-primary !text-white shadow-card hover:!bg-brand-primaryDark disabled:!opacity-60"
            onClick={onPay}
            disabled={payDisabled}
          >
            {invoiceLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />} {invoiceLoading ? t("parent.checking") : invoice ? t("parent.pay", { amount: formatCurrency(invoiceBalance(invoice), invoice.currency) }) : t("parent.unavailable")}
          </Button>
          {invoiceMissing && (
            <p className="mt-2 text-[11px] font-medium text-muted-foreground">
              {t("parent.noInvoice", { status: child.feeStatus })}
            </p>
          )}
        </>
      ) : invoiceFailed ? null : (
        <p className="mt-4 text-xs font-medium text-success">{t("parent.allCaughtUp")}</p>
      )}
    </Card>
  );
}

function UpcomingRow({ session, onCancelled }: { session: ClassSession; onCancelled?: () => void }) {
  const { t } = useI18n();
  const joinable = isJoinable(session);
  return (
    <div className="flex flex-col items-start gap-3 rounded-lg border border-border bg-muted/30 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 w-full sm:w-auto">
        <p className="truncate text-sm font-semibold text-foreground">{session.title}</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {formatDate(session.date, "long")} · {formatTimeLabel(session.startTime)} {getUserTimeZoneAbbreviation()} · {session.teacherName}
        </p>
      </div>
      <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
        <SessionStatusBadge status={session.status} label={sessionStatusLabel(session)} />
        <ParentCancelClassButton session={session} onCancelled={onCancelled} />
        {joinable ? (
          <Button size="sm" asChild>
            <Link
              to={`/parent/live/${session.id}`}
              state={session.meetingRoomId ? { room: session.meetingRoomId, title: session.title } : undefined}
            >
              <Video className="h-3.5 w-3.5" /> {t("parent.join")}
            </Link>
          </Button>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              {/* tabIndex: the Button is disabled and unreachable by keyboard on its own —
                  without this the join-hint tooltip a mouse user sees on hover has no
                  keyboard equivalent. */}
              <span tabIndex={0}>
                <Button size="sm" variant="outline" disabled>
                  <Video className="h-3.5 w-3.5" /> {t("parent.join")}
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>{joinHint(session)}</TooltipContent>
          </Tooltip>
        )}
      </div>
    </div>
  );
}

function RecentRow({ session }: { session: ClassSession }) {
  const { t } = useI18n();
  const Icon = session.status === "completed" ? CheckCircle2 : session.status === "noshow" ? Clock3 : XCircle;
  const toneClass =
    session.status === "completed"
      ? "bg-success/15 text-success"
      : session.status === "noshow"
        ? "bg-warning/20 text-warning-foreground"
        : "bg-destructive/10 text-destructive";
  return (
    <div className="flex items-start gap-3">
      <span className={cn("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", toneClass)}>
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{session.title}</p>
        <p className="text-xs text-muted-foreground">
          {formatDate(session.date, "long")} · {session.teacherName}
        </p>
        {session.recordingAvailable && (
          // Class recordings live on their own dedicated page (Resources is for
          // teacher-uploaded worksheets/books/videos, a separate thing — Resources.tsx's own
          // description points here too). This used to send a parent who clicked straight from
          // the dashboard to Resources instead, which never has recordings on it — reading
          // "No reading books yet" there, a parent had every reason to conclude the recording
          // didn't exist at all rather than that this link just went to the wrong page.
          <Link to="/parent/recordings" className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
            <PlayCircle className="h-3 w-3" /> {t("parent.recordingAvailable")}
          </Link>
        )}
      </div>
      <SessionStatusBadge status={session.status} />
    </div>
  );
}

/** One submitted-but-unreviewed (or rejected) enrollment, with the answers the parent gave. */
function PendingEnrollments({
  forms,
  courseOptions,
}: {
  forms: ApiEnrollmentForm[];
  courseOptions: { id: string; name: string }[];
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-4">
      {forms.map((form) => {
        const answers = parseAnswers(form.formDataJson);
        const text = (key: string) => (typeof answers[key] === "string" && answers[key] ? String(answers[key]) : "—");
        const childName = text("childName") === "—" ? t("parent.namePending") : text("childName");
        const rejected = form.status === "Rejected";
        const courseName = courseOptions.find((c) => c.id === answers.courseInterest)?.name ?? "—";
        const schedulePreference = formatSchedulePreference(readSchedulePreference(answers));

        return (
          <Card key={form.id} className={cn("p-5", rejected ? "border-destructive/40 bg-destructive/5" : "border-warning/40 bg-warning/5")}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-xl",
                    rejected ? "bg-destructive/10 text-destructive" : "bg-warning/20 text-warning-foreground"
                  )}
                >
                  <Clock3 className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-semibold text-foreground">{childName}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("parent.submitted", { date: form.submittedAtUtc ? formatDate(form.submittedAtUtc, "long") : "—" })}
                  </p>
                </div>
              </div>
              <Badge variant={rejected ? "destructive" : "warning"}>{rejected ? t("parent.needsChanges") : t("parent.pendingApproval")}</Badge>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-x-4 gap-y-3 text-sm sm:grid-cols-3 lg:grid-cols-6">
              <PendingValue label={t("parent.dob")} value={text("dob") === "—" ? "—" : formatDate(text("dob"))} />
              <PendingValue label={t("parent.grade")} value={text("grade")} />
              <PendingValue label={t("parent.school")} value={text("schoolName")} />
              <PendingValue label={t("parent.course")} value={courseName} />
              <PendingValue label={t("parent.schedule")} value={schedulePreference} />
              <PendingValue label={t("parent.startDate")} value={text("startDate") === "—" ? "—" : formatDate(text("startDate"))} />
            </div>

            <p className="mt-4 text-xs text-muted-foreground">
              {rejected
                ? t("parent.corrections")
                : form.childId
                  ? t("parent.thanks")
                  : t("parent.reviewing")}
            </p>
            {rejected && (
              <Button size="sm" asChild className="mt-3">
                <Link to={resubmitPath(form)}>
                  {t("parent.editResubmit")} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            )}
          </Card>
        );
      })}
    </div>
  );
}

function PendingValue({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-medium capitalize text-foreground">{value}</p>
    </div>
  );
}

function EnrollmentGate({ child }: { child: Child }) {
  const { t } = useI18n();
  return (
    <Card className="border-warning/40 bg-warning/5 p-8 text-center">
      <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-warning/20 text-warning-foreground">
        <AlertTriangle className="h-7 w-7" />
      </span>
      <h2 className="text-lg font-bold text-foreground">{t("parent.finishTitle", { name: child.name.split(" ")[0] })}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        {t("parent.finishDesc", { name: child.name.split(" ")[0] })}
      </p>
      <Button asChild className="mt-5">
        <Link to={`/parent/enrollment?childId=${child.id}`}>
          {t("parent.completeEnrollment")} <ArrowRight className="h-4 w-4" />
        </Link>
      </Button>
    </Card>
  );
}
