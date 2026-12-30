import { Link } from "react-router-dom";
import {
  Award,
  BookOpen,
  CalendarCheck2,
  ClipboardList,
  FileText,
  Flame,
  Gamepad2,
  Lock,
  Medal,
  Sparkles,
  Star,
  TrendingUp,
  Video,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { InlineAlert } from "@/components/InlineAlert";
import { MultiChildSwitcher } from "@/components/MultiChildSwitcher";
import { apiEnabled } from "@/lib/api";
import { useApiData } from "@/api/hooks";
import { sessionBelongsToChild } from "@/lib/sessionForChild";
import { useSession, type SessionChild } from "@/state/session";
import { getParentDashboard, getParentResources, getParentSchedule, type ApiParentDashboard } from "@/api/parentPortal";
import { toFrontendSession } from "@/api/sessions";
import { toFrontendResource } from "@/api/resources";
import { getChildrenProgress, type StudentProgress } from "@/api/curriculum";
import { getStudentStars, type StudentStars } from "@/api/studentHome";
import { CHART_PALETTE } from "@/lib/roles";
import { compareSessionAsc, isJoinable, joinHint } from "@/features/parent/utils";
import { utcIsoToLocalDateTime } from "@/lib/datetime";
import { formatDate, formatTimeLabel } from "@/lib/utils";
import type { ClassSession, Resource } from "@/types";

// A true flame-red, not derived from CHART_PALETTE (which has no red) — the one
// deliberate exception among these badges, since "streak" is a fire icon and
// needs to actually read as fire, not as whichever chart color happened to be free.
const STREAK_FLAME_RED = "#DC2626";

const UPCOMING_DAYS = 30;

/**
 * The child-facing screen. Children have no login of their own, so this is always a parent
 * showing it to (or previewing it for) one of their own children. Everything on it is that
 * child's real data; where there is none yet, it says so.
 */
export default function StudentDashboard() {
  const { children, activeChildId, childrenLoading, childrenError, reloadChildren } = useSession();
  const child = children.find((c) => c.id === activeChildId) ?? children[0];

  if (!apiEnabled() || !child) {
    return (
      <div className="font-display">
        <PageHeader eyebrow="Student" title="My Learning" description="Classes, books, stars and progress for your child." />
        {childrenLoading ? (
          <div role="status" aria-label="Loading" className="space-y-4">
            <Skeleton className="h-40 w-full rounded-2xl" />
            <Skeleton className="h-28 w-full rounded-2xl" />
          </div>
        ) : childrenError ? (
          <ErrorState title="Couldn't load your children" description={childrenError} onRetry={reloadChildren} />
        ) : (
          <EmptyState
            icon={Sparkles}
            title="No child to show yet"
            description="Sign in with a parent account. Once a child is enrolled, their classes, books and stars appear here."
          />
        )}
      </div>
    );
  }

  // Keyed so switching child never shows the previous child's numbers while loading.
  return <StudentHome key={child.id} child={child} familyChildren={children} />;
}

function StudentHome({ child, familyChildren }: { child: SessionChild; familyChildren: SessionChild[] }) {
  const firstName = child.name.split(" ")[0];

  const dashboard = useApiData<ApiParentDashboard | null>(() => getParentDashboard(), null);
  const schedule = useApiData<ClassSession[]>(
    () =>
      getParentSchedule(
        new Date(Date.now() - 86400_000).toISOString(),
        new Date(Date.now() + UPCOMING_DAYS * 86400_000).toISOString()
      ).then((s) => s.map(toFrontendSession)),
    []
  );
  const resources = useApiData<Resource[]>(
    () =>
      getParentResources().then((items) =>
        items.map(toFrontendResource).filter((r) => r.type === "book" || r.type === "worksheet")
      ),
    []
  );
  const progress = useApiData<StudentProgress[]>(() => getChildrenProgress(), []);
  const awards = useApiData<StudentStars | null>(() => getStudentStars(child.id), null);

  // Scoped to this child — a sibling's class must never show up here.
  const today = utcIsoToLocalDateTime(new Date().toISOString()).date;
  const mine = schedule.data
    .filter((s) => (s.status === "scheduled" || s.status === "demo") && sessionBelongsToChild(s, child.id, familyChildren))
    .sort(compareSessionAsc);
  const todays = mine.filter((s) => s.date === today);
  const todaySession = todays.find(isJoinable) ?? todays[todays.length - 1];
  const upcoming = mine.filter((s) => s.date > today).slice(0, 3);

  const summary = dashboard.data?.children.find((c) => c.childId === child.id);
  const classesCompleted = summary?.classesCompleted ?? 0;
  const classesRemaining = summary?.classesRemaining ?? 0;
  // Undefined (not 0) when nothing has been marked yet — distinct from a real 0%.
  const attendancePercent = summary?.attendancePercent == null ? undefined : Math.round(summary.attendancePercent);
  const totalClasses = classesCompleted + classesRemaining;
  const progressPercent = totalClasses > 0 ? Math.round((classesCompleted / totalClasses) * 100) : 0;
  const myStars = awards.data?.stars;
  const myEarnedBadges = awards.data?.badges ?? [];
  const myLevels = progress.data.filter((p) => p.childId === child.id);

  const badges = [
    { label: "First Class", icon: Sparkles, earned: classesCompleted >= 1, color: CHART_PALETTE[4] },
    { label: "Reading Rocket", icon: BookOpen, earned: classesCompleted >= 10, color: CHART_PALETTE[3] },
    { label: "Star Collector", icon: Star, earned: (myStars ?? 0) >= 10, color: CHART_PALETTE[6] },
    { label: "Super Streak", icon: Flame, earned: (attendancePercent ?? 0) >= 90 && classesCompleted >= 5, color: STREAK_FLAME_RED },
    { label: "Perfect Attendance", icon: CalendarCheck2, earned: (attendancePercent ?? 0) >= 95 && classesCompleted >= 1, color: CHART_PALETTE[2] },
  ];

  const ringCircumference = 2 * Math.PI * 42;
  const ringOffset = ringCircumference - (progressPercent / 100) * ringCircumference;
  const loadError = dashboard.error ?? schedule.error ?? progress.error ?? awards.error;

  return (
    <div className="font-display">
      <PageHeader eyebrow="My Learning" title={`Hey ${firstName}! 👋`} description="Your classes, books and stars." />

      {familyChildren.length > 1 && (
        <div className="mb-4">
          <MultiChildSwitcher />
        </div>
      )}

      {loadError && (
        <InlineAlert variant="warning" className="mb-4">
          Some of {firstName}&apos;s details could not be loaded ({loadError}).
        </InlineAlert>
      )}

      {/* Today's class — big, friendly, hard to miss */}
      <Card data-tone={0} className="tone-soft overflow-hidden rounded-2xl p-6 sm:p-8">
        {schedule.loading ? (
          <Skeleton className="h-20 w-full" />
        ) : todaySession ? (
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-4">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center tone-solid rounded-2xl shadow-pop">
                <Video className="h-7 w-7" />
              </span>
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#ffd24a] px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide text-[#1c0f4f]">
                  Today&apos;s Class
                </span>
                <h2 className="mt-2 text-xl font-bold text-foreground sm:text-2xl">{todaySession.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  With {todaySession.teacherName} · {formatTimeLabel(todaySession.startTime)} · {todaySession.duration} minutes
                </p>
              </div>
            </div>
            <div className="flex w-full flex-col items-stretch gap-2 sm:w-auto sm:items-end">
              {isJoinable(todaySession) ? (
                <Button size="lg" asChild className="w-full sm:w-auto">
                  {/* Same /parent/live route + route-state shape the demo dashboard and
                      parent/Schedule.tsx use — LiveClassroom reads state.room to join
                      directly, so this no longer forces an extra trip through Schedule. */}
                  <Link
                    to={`/parent/live/${todaySession.id}`}
                    state={todaySession.meetingRoomId ? { room: todaySession.meetingRoomId, title: todaySession.title } : undefined}
                  >
                    <Video className="h-4 w-4" />
                    Join Class
                  </Link>
                </Button>
              ) : (
                <Tooltip>
                  <TooltipTrigger asChild>
                    {/* tabIndex: the Button inside is disabled (so browsers pull it out of
                        the tab order entirely) — without this, the join-hint tooltip a
                        mouse user gets on hover is unreachable by keyboard at all. */}
                    <span tabIndex={0} className="w-full sm:w-auto">
                      <Button size="lg" variant="outline" disabled className="w-full sm:w-auto">
                        <Video className="h-4 w-4" />
                        Join Class
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>{joinHint(todaySession)}</TooltipContent>
                </Tooltip>
              )}
              <p className="text-center text-xs text-muted-foreground sm:text-right">You can join 10 minutes before it starts</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <span className="tone-solid flex h-14 w-14 items-center justify-center rounded-2xl">
              <Sparkles className="h-7 w-7" />
            </span>
            <h2 className="text-xl font-bold text-foreground">
              {schedule.error ? "We couldn't check today's classes" : "No class today — enjoy the day off!"}
            </h2>
          </div>
        )}

        {upcoming.length > 0 && (
          <div className="mt-5 border-t border-primary/15 pt-4">
            <p className="text-sm font-semibold text-foreground">Coming up</p>
            <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
              {upcoming.map((s) => (
                <li key={s.id}>
                  <span className="font-semibold text-foreground">{formatDate(s.date)}</span> · {formatTimeLabel(s.startTime)} · {s.title}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>

      {/* Games and test results have their own pages */}
      <div className="mt-4 grid grid-cols-2 gap-4">
        {[
          { to: "/student/games", label: "My Games", icon: Gamepad2, tone: 4 },
          { to: "/student/results", label: "My Results", icon: ClipboardList, tone: 5 },
        ].map((item) => (
          <Link key={item.to} to={item.to} className="rounded-xl">
            <Card data-tone={item.tone} className="tone-soft flex h-full flex-col items-center gap-3 rounded-2xl p-5 text-center hover:shadow-pop">
              <span className="tone-solid flex h-14 w-14 items-center justify-center rounded-2xl">
                <item.icon className="h-6 w-6" />
              </span>
              <span className="text-lg font-bold">{item.label}</span>
            </Card>
          </Link>
        ))}
      </div>

      {/* Progress, attendance & stars */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card data-tone={1} className="tone-soft flex items-center gap-4 p-5">
          <div className="relative h-24 w-24 shrink-0">
            <svg viewBox="0 0 96 96" className="h-24 w-24 -rotate-90">
              <circle cx="48" cy="48" r="42" fill="none" stroke="hsl(var(--card))" strokeWidth="9" />
              <circle
                cx="48"
                cy="48"
                r="42"
                fill="none"
                stroke="var(--tone-c)"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold text-foreground">{totalClasses > 0 ? `${progressPercent}%` : "—"}</span>
            </div>
          </div>
          <div>
            <p className="text-base font-bold">My Classes</p>
            <p className="mt-1 text-sm font-medium">
              {totalClasses > 0 ? `${classesCompleted} of ${totalClasses} classes done` : "No classes planned yet"}
            </p>
          </div>
        </Card>

        <Card data-tone={3} className="tone-soft p-5">
          <p className="text-base font-bold">Attendance</p>
          <p className="mt-3 text-2xl font-bold text-foreground sm:text-3xl">
            {attendancePercent === undefined ? "—" : `${attendancePercent}%`}
          </p>
          <p className="mt-2 text-sm font-medium">
            {attendancePercent === undefined
              ? "No classes completed yet"
              : attendancePercent >= 90
                ? "You're on fire — keep it up! 🔥"
                : "Every class counts!"}
          </p>
        </Card>

        <Card data-tone={2} className="tone-soft p-5">
          <p className="text-base font-bold">My Stars</p>
          <p className="mt-3 text-2xl font-bold text-foreground sm:text-3xl">{myStars === undefined ? "—" : `${myStars} ⭐`}</p>
          <p className="mt-2 text-sm font-medium">You earn stars in your live classes.</p>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Level on each course */}
        <Card data-tone={1} className="p-5">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg tone-solid">
              <TrendingUp className="h-[18px] w-[18px]" />
            </span>
            <h3 className="text-base font-semibold text-foreground">My Level</h3>
          </div>
          {progress.loading && myLevels.length === 0 ? (
            <Skeleton className="h-24 w-full rounded-xl" />
          ) : myLevels.length === 0 ? (
            <EmptyState icon={TrendingUp} title="Your learning path starts soon" description="Your levels will show here once your teacher sets them up." className="py-8" />
          ) : (
            <div className="flex flex-col gap-4">
              {myLevels.map((p) => {
                const current = p.levels.find((l) => l.id === p.currentLevelId);
                return (
                  <div key={p.courseId}>
                    <p className="text-sm font-semibold text-foreground">{p.courseName}</p>
                    <p className="text-xs text-muted-foreground">{current ? `You are on ${current.name}` : "Just getting started"}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {p.levels.map((l) => (
                        <span
                          key={l.id}
                          className={
                            l.id === p.currentLevelId
                              ? "rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground"
                              : "rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground"
                          }
                        >
                          {l.name}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card data-tone={4} className="p-5">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg tone-solid">
              <Medal className="h-[18px] w-[18px]" />
            </span>
            <h3 className="text-base font-semibold text-foreground">My Badges</h3>
          </div>
          {myEarnedBadges.length > 0 && (
            <div className="mb-4 flex flex-wrap gap-2 border-b border-border pb-4">
              {myEarnedBadges.map((label) => (
                <span
                  key={label}
                  data-tone={4}
                  className="flex items-center gap-1.5 rounded-full tone-soft px-3 py-1.5 text-xs font-semibold"
                >
                  <Award className="h-3.5 w-3.5" /> {label}
                </span>
              ))}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {badges.map((badge) => (
              <div
                key={badge.label}
                className={
                  badge.earned
                    ? "flex flex-col items-center gap-2 rounded-xl border border-border bg-card px-3 py-4 text-center shadow-card"
                    : "flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-muted/30 px-3 py-4 text-center"
                }
              >
                <span
                  className="relative flex h-11 w-11 items-center justify-center rounded-full"
                  style={{ backgroundColor: badge.earned ? `${badge.color}1A` : undefined, color: badge.earned ? badge.color : undefined }}
                >
                  {badge.earned ? <badge.icon className="h-5 w-5" /> : <Lock className="h-4 w-4 text-muted-foreground" />}
                </span>
                <p className={`text-xs font-semibold leading-tight ${badge.earned ? "text-foreground" : "text-muted-foreground"}`}>{badge.label}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Books & practice sheets (shared with the family) */}
      <Card data-tone={5} className="mt-6 p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg tone-solid">
              <BookOpen className="h-[18px] w-[18px]" />
            </span>
            <h3 className="text-base font-semibold text-foreground">My Books &amp; Worksheets</h3>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/parent/resources">Open</Link>
          </Button>
        </div>
        {resources.error ? (
          <ErrorState title="Couldn't load your books" description={resources.error} onRetry={resources.reload} className="py-8" />
        ) : resources.loading && resources.data.length === 0 ? (
          <Skeleton className="h-24 w-full rounded-xl" />
        ) : resources.data.length === 0 ? (
          <EmptyState icon={BookOpen} title="Your bookshelf is waiting" description="No books or worksheets yet — they appear here when your teacher shares them." className="py-8" />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[...resources.data]
              .sort((a, b) => b.uploadedOn.localeCompare(a.uploadedOn))
              .slice(0, 6)
              .map((r) => (
                <Link
                  key={r.id}
                  to="/parent/resources"
                  className="flex items-start gap-3 rounded-xl border border-border bg-muted/20 p-4 hover:border-primary"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                    {r.type === "book" ? <BookOpen className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-foreground">{r.title}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {r.type === "book" ? "Storybook" : "Worksheet"} · Added {formatDate(r.uploadedOn)}
                    </span>
                  </span>
                </Link>
              ))}
          </div>
        )}
      </Card>
    </div>
  );
}
