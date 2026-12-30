import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { CalendarDays, CheckCircle2, Clock, Link2, PartyPopper, UserCheck, Users } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { KpiCard } from "@/components/KpiCard";
import { InlineAlert } from "@/components/InlineAlert";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { TEACHERS } from "@/data/users";
import { SESSIONS } from "@/data/sessions";
import { LEAVE_REQUESTS } from "@/data/leaves";
import { apiEnabled } from "@/lib/api";
import { useApiData } from "@/api/hooks";
import { usePortalBase } from "@/lib/portalBase";
import { listHolidays, listLeave, toFrontendLeave } from "@/api/academicOps";
import { listTeacherOptions } from "@/api/batches";
import { listTeacherDetails, type TeacherDetailSummary } from "@/api/teacherDetails";
import { BOX_COLORS } from "@/lib/boxColors";
import { getInitials } from "@/lib/utils";
import { useSession } from "@/state/session";
import { TeacherCalendarDialog, TeacherFormLinkDialog, TeacherPersonalDialog, type TeacherBox } from "./TeacherBoxDialogs";
import type { LeaveRequest } from "@/types";

/** Whether `dateKey` (a local "yyyy-MM-dd") falls anywhere within the leave's own span —
 *  inclusive of its last day. Exact equality against `date` (the start only) used to mark
 *  just the first day of a multi-day leave as covered, leaving the rest showing "Available". */
function leaveCoversDate(leave: LeaveRequest, dateKey: string): boolean {
  if (leave.startAtUtc && leave.endAtUtc) {
    return dateKey >= leave.startAtUtc.slice(0, 10) && dateKey <= leave.endAtUtc.slice(0, 10);
  }
  return leave.date === dateKey;
}

// Deterministic reference clock for the mock universe; API mode uses the real clock.
const NOW = new Date("2026-07-09T12:00:00");
/**
 * One box per teacher. The box opens that teacher's calendar (full and available slots); from
 * there an admin opens the personal details the teacher sent through the form. Leave requests
 * are decided on Leave Management, not here.
 */
export default function AdminAvailability() {
  const usingApi = apiEnabled();
  const [now] = useState(() => (usingApi ? new Date() : NOW));
  const today = format(now, "yyyy-MM-dd");

  const { data: apiLeaves, loading: leavesLoading, error: leavesError, reload } = useApiData<LeaveRequest[]>(
    () => listLeave().then((items) => items.map(toFrontendLeave)),
    LEAVE_REQUESTS
  );
  const { data: apiTeachers, loading: teachersLoading, error: teachersError } = useApiData(() => listTeacherOptions(), [], undefined, { cacheKey: "teacherOptions" });
  const { data: apiHolidays, loading: holidaysLoading, error: holidaysError } = useApiData(() => listHolidays(), []);
  const { data: details, loading: detailsLoading, error: detailsError, reload: reloadDetails } = useApiData<TeacherDetailSummary[]>(() => listTeacherDetails(), []);
  const kpiLoading = leavesLoading || teachersLoading || holidaysLoading;
  const loadError = leavesError || teachersError || holidaysError || detailsError;
  const leaves = usingApi ? apiLeaves : LEAVE_REQUESTS;

  const teacherRoster = useMemo(
    () =>
      usingApi
        ? apiTeachers.map((t) => ({
            id: t.teacherProfileId,
            name: t.fullName,
            department: t.departmentName ?? "",
            status: "active" as const,
          }))
        : TEACHERS,
    [usingApi, apiTeachers]
  );
  const activeTeachers = useMemo(() => teacherRoster.filter((t) => t.status === "active"), [teacherRoster]);
  const holidayDates = useMemo(() => new Set(apiHolidays.map((h) => h.date.slice(0, 10))), [apiHolidays]);

  const pendingCount = leaves.filter((l) => l.status === "pending").length;
  const approvedUpcomingCount = leaves.filter(
    (l) => l.status === "approved" && (l.endAtUtc ? l.endAtUtc.slice(0, 10) : l.date) >= today
  ).length;
  const holidaysThisMonth = useMemo(
    () =>
      usingApi
        ? apiHolidays.filter((h) => h.date.slice(0, 7) === today.slice(0, 7)).length
        : SESSIONS.filter((s) => s.status === "holiday" && s.date.startsWith("2026-07")).length,
    [usingApi, apiHolidays, today]
  );
  const teachersOnLeaveToday = useMemo(() => {
    const ids = new Set<string>();
    leaves.filter((l) => l.status === "approved" && leaveCoversDate(l, today)).forEach((l) => ids.add(l.teacherId));
    if (!usingApi) SESSIONS.filter((s) => s.date === today && s.status === "leave").forEach((s) => ids.add(s.teacherId));
    return ids.size;
  }, [leaves, usingApi, today]);
  const base = usePortalBase();
  const { role } = useSession();
  const isAdmin = role === "admin" && usingApi;
  const activeTeachersToday = activeTeachers.length - teachersOnLeaveToday;

  const boxes = useMemo<TeacherBox[]>(() => {
    const sent = new Map(details.filter((d) => d.teacherProfileId).map((d) => [d.teacherProfileId, d]));
    const withLogin = activeTeachers.map((t) => ({
      key: t.id,
      name: t.name,
      department: t.department ?? "",
      teacherProfileId: t.id as string | null,
      detailId: sent.get(t.id)?.id ?? null,
      workingHours: sent.get(t.id)?.workingHours ?? [],
    }));
    const known = new Set(activeTeachers.map((t) => t.id));
    const formOnly = details
      .filter((d) => !d.teacherProfileId || !known.has(d.teacherProfileId))
      .map((d) => ({ key: d.id, name: d.fullName, department: "", teacherProfileId: null, detailId: d.id, workingHours: d.workingHours }));
    return [...withLogin, ...formOnly].map((b, i) => ({ ...b, color: BOX_COLORS[i % BOX_COLORS.length] }));
  }, [activeTeachers, details]);

  const [open, setOpen] = useState<{ key: string; view: "calendar" | "personal" } | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const box = boxes.find((b) => b.key === open?.key);

  const isHoliday = (date: string) => (usingApi ? holidayDates.has(date) : SESSIONS.some((s) => s.date === date && s.status === "holiday"));
  const isLeave = (teacherId: string | null, date: string) =>
    leaves.some((l) => l.teacherId === teacherId && l.status === "approved" && leaveCoversDate(l, date)) ||
    (!usingApi && SESSIONS.some((s) => s.teacherId === teacherId && s.date === date && s.status === "leave"));

  return (
    <div>
      <PageHeader
        eyebrow="People"
        title="Teacher Availability"
        description="Open a teacher's box to see which slots are full and which are available."
        actions={
          <div className="flex flex-wrap gap-2">
            {pendingCount > 0 && (
              <Button asChild variant="outline">
                <Link to={`${base}/leave`}>
                  <Clock className="h-4 w-4" /> {pendingCount} pending leave request{pendingCount === 1 ? "" : "s"}
                </Link>
              </Button>
            )}
            {isAdmin && (
              <Button onClick={() => setLinkOpen(true)}>
                <Link2 className="h-4 w-4" /> Teacher form link
              </Button>
            )}
          </div>
        }
      />

      {usingApi && loadError && (
        <InlineAlert variant="warning" className="mb-4 mt-4">
          Could not load availability data ({loadError}) — the boxes below may be incomplete.{" "}
          <button type="button" className="underline" onClick={() => { reload(); reloadDetails(); }}>
            Retry
          </button>
        </InlineAlert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Active Teachers Today" value={String(activeTeachersToday)} icon={UserCheck} tone="primary" loading={kpiLoading} />
        <KpiCard label="Pending Leave Requests" value={String(pendingCount)} icon={Clock} tone="warning" loading={kpiLoading} />
        <KpiCard label="Approved Leave (Upcoming)" value={String(approvedUpcomingCount)} icon={CheckCircle2} tone="success" loading={kpiLoading} />
        <KpiCard label="Holidays This Month" value={String(holidaysThisMonth)} icon={PartyPopper} tone="neutral" loading={kpiLoading} />
      </div>

      {boxes.length === 0 ? (
        !kpiLoading && !detailsLoading && !loadError && (
          <EmptyState icon={Users} title="No teachers yet" description="Send the teacher form link. Each teacher who fills it in gets a box here." />
        )
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {boxes.map((b) => (
            <button
              key={b.key}
              type="button"
              onClick={() => setOpen({ key: b.key, view: "calendar" })}
              className="flex min-h-[10rem] flex-col items-start justify-between gap-3 rounded-xl p-4 text-left text-white shadow-soft transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:p-5"
              style={{ backgroundColor: b.color }}
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 text-base font-bold">{getInitials(b.name)}</span>
              <span className="min-w-0 max-w-full">
                <span className="block break-words text-lg font-bold leading-tight">{b.name}</span>
                {(b.department || !b.teacherProfileId) && <span className="mt-0.5 block text-sm">{b.teacherProfileId ? b.department : "No login yet"}</span>}
                <span className="mt-2 flex items-center gap-1.5 text-xs font-semibold">
                  <CalendarDays className="h-3.5 w-3.5 shrink-0" /> {isLeave(b.teacherProfileId, today) ? "On leave today" : "See calendar"}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}

      {box && open?.view === "calendar" && (
        <TeacherCalendarDialog
          box={box}
          now={now}
          isLeave={(date) => isLeave(box.teacherProfileId, date)}
          isHoliday={isHoliday}
          onPersonal={isAdmin ? () => setOpen({ key: box.key, view: "personal" }) : undefined}
          onClose={() => setOpen(null)}
        />
      )}
      {box && open?.view === "personal" && (
        <TeacherPersonalDialog
          box={box}
          logins={activeTeachers.filter((t) => t.id === box.teacherProfileId || !details.some((d) => d.teacherProfileId === t.id)).map((t) => ({ id: t.id, name: t.name }))}
          onSaved={() => {
            setOpen(null);
            reloadDetails();
          }}
          onSendForm={() => {
            setOpen(null);
            setLinkOpen(true);
          }}
          onClose={() => setOpen(null)}
        />
      )}
      {linkOpen && <TeacherFormLinkDialog onClose={() => setLinkOpen(false)} />}
    </div>
  );
}
