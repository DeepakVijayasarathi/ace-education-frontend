import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BarChart3,
  BookOpen,
  CalendarClock,
  CalendarDays,
  CalendarX2,
  ChevronRight,
  Filter,
  GraduationCap,
  IndianRupee,
  Lightbulb,
  MessageSquareText,
  Plus,
  RefreshCw,
  Target,
  Users,
  UsersRound,
  Wallet,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui/card";
import { InlineAlert } from "@/components/InlineAlert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApiData } from "@/api/hooks";
import { getBusinessOverview, type ApiBusinessOverview } from "@/api/reports";
import { demoBusinessOverview } from "@/data/businessOverview";
import { apiEnabled } from "@/lib/api";
import { useSession } from "@/state/session";
import { cn, formatCurrency, formatDate, formatNumber, formatTimeLabel } from "@/lib/utils";
import type { ClassSession } from "@/types";

interface Props {
  /** null = not known, so the panel never claims a day without classes it couldn't check. */
  todaySessions: ClassSession[] | null;
  sessionsError: string | null;
  onRetrySessions: () => void;
}

/** A figure that isn't known (still loading, failed, or nothing to work it out from) is a dash, never a zero. */
const show = (value: number | null | undefined, format: (n: number) => string = formatNumber) =>
  value === null || value === undefined ? "—" : format(value);
const percent = (n: number) => `${formatNumber(Math.round(n))}%`;
/** 486200 -> "4.86 L", the way the academy reads its money. */
const lakhs = (n: number) => (n >= 100000 ? `${Number((n / 100000).toFixed(2))} L` : n >= 1000 ? `${Number((n / 1000).toFixed(1))}k` : formatNumber(n));

/** Counts up to the value on first show; jumps straight there when motion is reduced. */
function useCountUp(target: number) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setShown(target);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 700);
      setShown(Math.round(target * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return shown;
}

interface StatProps {
  label: string;
  hint: string;
  value: number | undefined;
  growth?: number | null;
  format?: (n: number) => string;
  to: string;
  icon: LucideIcon;
}

function Stat({ label, hint, value, growth, format = formatNumber, to, icon: Icon }: StatProps) {
  const shown = useCountUp(value ?? 0);
  const up = (growth ?? 0) >= 0;
  return (
    <Link
      to={to}
      className="kpi-card group flex flex-col gap-2 rounded-2xl border border-border bg-card p-5 shadow-soft transition duration-200 hover:shadow-pop focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
        <span className="kpi-icon flex h-14 w-14 shrink-0 items-center justify-center rounded-full">
          <Icon className="h-7 w-7" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{label}</p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-xl font-bold text-foreground sm:text-2xl">{value === undefined ? "—" : format(shown)}</span>
            {growth !== null && growth !== undefined && (
              <span
                title="Compared with last month"
                className={cn(
                  "inline-flex items-center gap-0.5 rounded-full bg-white px-2 py-0.5 text-xs font-bold dark:bg-black/30",
                  up ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"
                )}
              >
                {up ? <ArrowUp className="h-3 w-3" aria-hidden /> : <ArrowDown className="h-3 w-3" aria-hidden />}
                {up ? "+" : ""}
                {percent(growth)}
              </span>
            )}
          </p>
        </div>
      </div>
      <p className="text-xs font-medium text-muted-foreground">{hint}</p>
    </Link>
  );
}

function Panel({ title, note, icon: Icon, tone, action, className, children }: {
  title: string;
  note?: string;
  icon: LucideIcon;
  tone: number;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card className={cn("min-w-0 rounded-2xl p-5", className)}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2.5 text-lg font-bold">
          <span data-tone={tone} className="tone-solid flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
            <Icon className="h-5 w-5" />
          </span>
          <span>
            {title} {note && <span className="text-xs font-semibold text-muted-foreground">({note})</span>}
          </span>
        </h2>
        {action}
      </div>
      {children}
    </Card>
  );
}

function Tile({ value, label, tone, to }: { value: string; label: string; tone: number; to: string }) {
  return (
    <Link
      to={to}
      data-tone={tone}
      className="tone-soft flex min-w-0 flex-col items-center justify-center rounded-xl px-2 py-3 text-center transition-shadow hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="text-xl font-bold tabular-nums">{value}</span>
      <span className="text-xs font-semibold">{label}</span>
    </Link>
  );
}

const viewAll = (to: string, label: string) => (
  <Link to={to} aria-label={label} className="flex items-center gap-1 text-sm font-semibold">
    View All <ArrowRight className="h-4 w-4" />
  </Link>
);

function RevenuePerformance({ data }: { data: ApiBusinessOverview | null }) {
  const [span, setSpan] = useState("12");
  const target = data?.monthlyTarget ?? null;
  const achieved = data && target ? Math.round((data.revenueThisMonth / target) * 100) : null;
  const ring = 2 * Math.PI * 42;
  const points = data?.revenueTrend.slice(-Number(span)) ?? [];
  return (
    <Panel
      title="Revenue Performance"
      icon={BarChart3}
      tone={0}
      className="lg:col-span-2"
      action={
        <Select value={span} onValueChange={setSpan}>
          <SelectTrigger className="h-9 w-40" aria-label="Chart period">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="6">Last 6 Months</SelectItem>
            <SelectItem value="12">Last 12 Months</SelectItem>
          </SelectContent>
        </Select>
      }
    >
      <div className="grid items-center gap-5 sm:grid-cols-[auto_minmax(0,1fr)]">
        <div className="flex flex-wrap items-center justify-center gap-5 sm:flex-col xl:flex-row">
          <dl className="space-y-3">
            <div>
              <dt className="text-xs font-semibold text-muted-foreground">Monthly Target</dt>
              <dd className="text-xl font-bold">
                {data && target === null ? (
                  <Link to="/admin/settings" className="text-sm font-semibold text-primary underline">
                    Set a target
                  </Link>
                ) : (
                  show(target, formatCurrency)
                )}
              </dd>
            </div>
            <div className="border-t border-border pt-3">
              <dt className="text-xs font-semibold text-muted-foreground">Collected</dt>
              <dd className="text-xl font-bold">{show(data?.revenueThisMonth, formatCurrency)}</dd>
            </div>
          </dl>
          <div className="relative h-32 w-32 shrink-0" role="img" aria-label={achieved === null ? "Target progress not known" : `${achieved}% of the monthly target achieved`}>
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
              <circle cx="50" cy="50" r="42" fill="none" strokeWidth="11" className="stroke-ace-purpleSoft dark:stroke-white/15" />
              {achieved !== null && achieved > 0 && (
                <circle cx="50" cy="50" r="42" fill="none" strokeWidth="11" strokeLinecap="round" stroke="#7c3aed" strokeDasharray={`${(Math.min(achieved, 100) / 100) * ring} ${ring}`} />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold">{show(achieved, percent)}</span>
              <span className="text-xs font-semibold text-muted-foreground">Achieved</span>
            </div>
          </div>
        </div>
        <div className="h-56 min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ left: 0, right: 26, top: 26, bottom: 0 }}>
              <defs>
                <linearGradient id="overviewRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7c3aed" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#7c3aed" stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} padding={{ left: 12, right: 8 }} />
              <YAxis tickLine={false} axisLine={false} fontSize={12} width={48} tickFormatter={lakhs} />
              <RTooltip
                formatter={(value: number) => [formatCurrency(value), "Received"]}
                contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))", background: "hsl(var(--card))", fontSize: 12 }}
              />
              <Area
                type="monotone"
                isAnimationActive={false}
                dataKey="revenue"
                stroke="#7c3aed"
                strokeWidth={2.5}
                fill="url(#overviewRevenue)"
                dot={{ r: 4, fill: "#fff", stroke: "#7c3aed", strokeWidth: 2 }}
                label={({ x, y, index, value }: { x: number; y: number; index: number; value: number }) =>
                  index === points.length - 1 ? (
                    <g key="latest">
                      <rect x={x - 36} y={y - 30} width={62} height={21} rx={5} fill="#5b21b6" />
                      <text x={x - 5} y={y - 15} textAnchor="middle" fontSize={12} fontWeight={700} fill="#fff">{`₹${lakhs(value)}`}</text>
                    </g>
                  ) : (
                    <g key={index} />
                  )
                }
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Panel>
  );
}

const COURSE_DOTS = ["#8b5cf6", "#3b82f6", "#65a30d", "#f97316", "#ec4899", "#eab308"];

function CoursePerformance({ data }: { data: ApiBusinessOverview | null }) {
  const courses = data?.courses ?? [];
  return (
    <Panel title="Course Performance" note="This Month" icon={BookOpen} tone={0} action={courses.length > 6 ? viewAll("/admin/courses", "View all courses") : undefined}>
      {!data ? (
        <p className="text-sm text-muted-foreground">—</p>
      ) : courses.length === 0 ? (
        <p className="text-sm text-muted-foreground">No students in a running batch and no fees received this month.</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="bg-ace-purpleSoft">
            <tr>
              <th className="rounded-l-lg px-2 py-2 text-left font-semibold">Course</th>
              <th className="px-2 py-2 text-center font-semibold">Active Students</th>
              <th className="rounded-r-lg px-2 py-2 text-right font-semibold">Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {courses.slice(0, 6).map((c, i) => (
              <tr key={c.name}>
                <td className="px-2 py-2.5 font-semibold">
                  <span className="flex items-center gap-2">
                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: COURSE_DOTS[i] }} />
                    {c.name}
                  </span>
                </td>
                <td className="px-2 py-2.5 text-center tabular-nums">{formatNumber(c.activeStudents)}</td>
                <td className="px-2 py-2.5 text-right font-semibold tabular-nums">{formatCurrency(c.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Panel>
  );
}

const plural = (n: number, one: string, many: string) => `${formatNumber(n)} ${n === 1 ? one : many}`;

function Attention({ data }: { data: ApiBusinessOverview | null }) {
  const a = data?.attention;
  const rows: { label: string; count: number | undefined; detail: (n: number) => string; to: string; icon: LucideIcon; tone: number }[] = [
    { label: "Fee Reminders", count: a?.feeReminders, detail: (n) => `${plural(n, "student", "students")} with pending payments`, to: "/admin/overdue", icon: CalendarClock, tone: 4 },
    { label: "Missed Classes", count: a?.missedClasses, detail: (n) => `${plural(n, "class requires", "classes require")} rescheduling`, to: "/admin/sessions", icon: CalendarX2, tone: 2 },
    { label: "Course Renewals", count: a?.courseRenewals, detail: (n) => `${plural(n, "student", "students")} nearing completion`, to: "/admin/marketing/renewals", icon: RefreshCw, tone: 5 },
    { label: "Parent Feedback", count: a?.parentFeedback, detail: (n) => `${plural(n, "feedback", "feedbacks")} pending collection`, to: "/admin/parent-feedback", icon: MessageSquareText, tone: 1 },
  ];
  return (
    <Panel title="Attention Required" icon={AlertTriangle} tone={4} className="h-full">
      <ul className="divide-y divide-border">
        {rows.map(({ label, count, detail, to, icon: Icon, tone }) => (
          <li key={label}>
            <Link to={to} className="flex items-center gap-3 rounded-lg py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <span data-tone={tone} className="tone-soft flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                <Icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold">{label}</span>
                <span className="block text-xs text-muted-foreground">{count === undefined ? "—" : detail(count)}</span>
              </span>
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-sm font-bold tabular-nums",
                  count ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-200" : "bg-muted text-muted-foreground"
                )}
              >
                {show(count)}
              </span>
              <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** Plain sentences drawn only from the figures on this page. */
function insights(d: ApiBusinessOverview): string[] {
  const top = d.courses.find((c) => c.revenue > 0);
  const gap = d.monthlyTarget === null ? null : d.monthlyTarget - d.revenueThisMonth;
  return [
    d.revenueGrowthPercent !== null &&
      (d.revenueGrowthPercent >= 0
        ? `Revenue is ${percent(d.revenueGrowthPercent)} above last month.`
        : `Revenue is ${percent(-d.revenueGrowthPercent)} below last month so far.`),
    gap !== null && (gap > 0 ? `${formatCurrency(gap)} more reaches this month's target.` : "This month's target is reached. 🎉"),
    top && `${top.name} brought in the most this month: ${formatCurrency(top.revenue)}.`,
    d.pendingFees > 0 && `${formatCurrency(d.pendingFees)} in fees is still to be collected.`,
    d.admissions.followUpsDue > 0 && `${plural(d.admissions.followUpsDue, "enquiry is", "enquiries are")} waiting for a follow-up call.`,
  ]
    .filter((line): line is string => Boolean(line))
    .slice(0, 4);
}

const QUICK_ACTIONS = [
  { label: "Add Student", to: "/admin/users", icon: Plus },
  { label: "Create Batch", to: "/admin/batches", icon: UsersRound },
  { label: "Add Course", to: "/admin/courses", icon: BookOpen },
  { label: "Schedule Class", to: "/admin/sessions", icon: CalendarDays },
];

export function DashboardOverview({ todaySessions, sessionsError, onRetrySessions }: Props) {
  const { userName } = useSession();
  const [fallback] = useState(() => (apiEnabled() ? null : demoBusinessOverview()));
  const { data: loaded, loading, error, reload } = useApiData<ApiBusinessOverview | null>(getBusinessOverview, fallback, null);
  const data = loading || error ? null : loaded;
  const lines = data ? insights(data) : [];

  return (
    <div className="mb-6 space-y-5">
      <div className="royal-hero rounded-2xl px-6 py-5">
        <h1 className="text-2xl font-bold">Welcome back, {userName.split(" ")[0]}! 👋</h1>
        <p className="text-sm font-semibold text-white">Your business at a glance • {formatDate(new Date().toISOString(), "long")}</p>
      </div>

      {error && !loading && (
        <InlineAlert variant="error">
          Couldn&apos;t load the business figures ({error}).{" "}
          <button type="button" className="underline" onClick={reload}>
            Retry
          </button>
        </InlineAlert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Total Students" hint="All-time registered students" value={data?.totalStudents} growth={data?.totalStudentsGrowthPercent} to="/admin/student-records" icon={Users} />
        <Stat label="Active Students" hint="Currently attending classes" value={data?.activeStudents} growth={data?.activeStudentsGrowthPercent} to="/admin/student-records" icon={GraduationCap} />
        <Stat label="Revenue This Month" hint="Actual fees received" value={data?.revenueThisMonth} growth={data?.revenueGrowthPercent} format={formatCurrency} to="/admin/billing" icon={IndianRupee} />
        <Stat label="Pending Fees" hint="Outstanding student payments" value={data?.pendingFees} format={formatCurrency} to="/admin/overdue" icon={Wallet} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <RevenuePerformance data={data} />
        <Panel title="Admissions Pipeline" note="This Month" icon={Filter} tone={2}>
          <div className="grid grid-cols-2 gap-3">
            <Tile tone={1} value={show(data?.admissions.newEnquiries)} label="New Enquiries" to="/admin/marketing/enquiries" />
            <Tile tone={0} value={show(data?.admissions.followUpsDue)} label="Follow-ups Due" to="/admin/marketing/follow-ups" />
            <Tile tone={4} value={show(data?.admissions.demoClasses)} label="Demo Classes" to="/admin/leads" />
            <Tile tone={5} value={show(data?.admissions.admissionsClosed)} label="Admissions Closed" to="/admin/enrollments" />
          </div>
          <p className="mt-4 flex items-center justify-center gap-2 text-sm font-semibold">
            <Target className="h-4 w-4 text-ace-purple" /> Conversion Rate: {show(data?.admissions.conversionRatePercent, percent)}
          </p>
        </Panel>
      </div>

      <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <CoursePerformance data={data} />
        <div className="flex min-w-0 flex-col gap-5">
          <Panel title="Teacher Overview" icon={UsersRound} tone={0} className="flex-1">
            <div className="grid grid-cols-2 gap-3">
              <Tile tone={0} value={show(data?.teachers.activeTeachers)} label="Active Teachers" to="/admin/users" />
              <Tile tone={1} value={show(data?.teachers.classesConducted)} label="Classes Conducted (This Month)" to="/admin/sessions" />
              <Tile tone={5} value={show(data?.teachers.attendancePercent, percent)} label="Teacher Attendance" to="/admin/reports" />
              <Tile tone={4} value={show(data?.teachers.paymentsPayable, formatCurrency)} label="Teacher Payments (Payable)" to="/admin/payouts" />
            </div>
          </Panel>
          <Panel title="Student Retention & Renewals" icon={RefreshCw} tone={3} className="flex-1">
            <div className="grid grid-cols-2 gap-3">
              <Tile tone={1} value={show(data?.retention.newStudents)} label="New Students (This Month)" to="/admin/student-records" />
              <Tile tone={0} value={show(data?.retention.coursesCompleted)} label="Courses Completed (This Month)" to="/admin/batches" />
              <Tile tone={4} value={show(data?.retention.dueForRenewal)} label="Due for Renewal" to="/admin/marketing/renewals" />
              <Tile tone={2} value={show(data?.retention.discontinued)} label="Discontinued (This Month)" to="/admin/alumni" />
            </div>
          </Panel>
        </div>
        <div className="min-w-0 lg:col-span-2 xl:col-span-1">
          <Attention data={data} />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title={todaySessions ? `Today's Classes (${todaySessions.length})` : "Today's Classes"} icon={CalendarDays} tone={5} action={viewAll("/admin/sessions", "View all classes")}>
          {sessionsError ? (
            <InlineAlert variant="error">
              Couldn&apos;t load today&apos;s classes ({sessionsError}).{" "}
              <button type="button" className="underline" onClick={onRetrySessions}>
                Retry
              </button>
            </InlineAlert>
          ) : todaySessions === null ? (
            <p className="text-sm text-muted-foreground">Loading today&apos;s classes…</p>
          ) : todaySessions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No classes scheduled today.</p>
          ) : (
            <ul className="divide-y divide-border">
              {todaySessions.slice(0, 5).map((s, i) => (
                <li key={s.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <span data-tone={i} className="tone-soft shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold">{formatTimeLabel(s.startTime)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{s.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">{s.teacherName}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Key Insights" icon={Lightbulb} tone={4}>
          {lines.length === 0 ? (
            <p className="text-sm text-muted-foreground">{data ? "Insights appear here once fees and enquiries come in." : "—"}</p>
          ) : (
            <ul className="space-y-3 text-sm font-medium">
              {lines.map((line, i) => (
                <li key={line} className="flex gap-2.5">
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: COURSE_DOTS[i] }} />
                  {line}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Quick Actions" icon={Zap} tone={2}>
          <div className="grid grid-cols-2 gap-3">
            {QUICK_ACTIONS.map(({ label, to, icon: Icon }, i) => (
              <Link
                key={to}
                to={to}
                data-tone={i + 1}
                className="tone-soft flex flex-col items-center gap-2 rounded-xl p-3 text-center text-xs font-bold transition-shadow hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span data-tone={i + 1} className="tone-solid flex h-10 w-10 items-center justify-center rounded-xl">
                  <Icon className="h-5 w-5" />
                </span>
                {label}
              </Link>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
