import {
  TrendingUp,
  ClipboardCheck,
  GraduationCap,
  CalendarCheck2,
  RefreshCw,
  Undo2,
  LayoutGrid,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RTooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { DashboardOverview } from "@/features/admin/DashboardOverview";
import { PayoutApprovalsBanner } from "@/components/PayoutApprovalsBanner";
import { PersonalMeetingButton } from "@/components/PersonalMeetingButton";
import { KpiCard } from "@/components/KpiCard";
import { MonthlyNumbersPanel } from "@/components/MonthlyNumbersPanel";
import { ChartCard } from "@/components/ChartCard";
import { Button } from "@/components/ui/button";
import { CHART_PALETTE } from "@/lib/roles";
import { formatCurrency, formatCurrencyAxisTick, formatNumber, formatPercent } from "@/lib/utils";
import {
  ADMIN_KPIS,
  ATTENDANCE_TREND,
  BATCH_OCCUPANCY_BY_COURSE,
  COURSE_REVENUE,
  DEPARTMENT_REVENUE,
  ENROLLMENT_FUNNEL,
  TEACHER_UTILIZATION,
} from "@/data/kpis";
import { SESSIONS } from "@/data/sessions";
import { apiEnabled } from "@/lib/api";
import { useMemo, useState } from "react";
import { useApiData } from "@/api/hooks";
import { getDashboardSummary } from "@/api/reports";
import { listSessions, todayWindow, toFrontendSession } from "@/api/sessions";
import type { ClassSession } from "@/types";

const TODAY = "2026-07-09";

// API mode starts from zeros/empties — never the demo numbers — until real aggregates arrive.
const ZERO_KPIS: typeof ADMIN_KPIS = {
  totalStudents: 0,
  activeStudents: 0,
  revenueThisMonth: 0,
  revenueGrowth: 0,
  enrollments: 0,
  conversionRate: 0,
  teacherUtilization: 0,
  attendanceRate: 0,
  renewalRate: 0,
  refundRate: 0,
  batchOccupancy: 0,
};

/** Local YYYY-MM-DD (matches the date key toFrontendSession produces). */
function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Category-axis tick that stays on one line: long names are cut with an ellipsis (full name on hover). */
function TruncatedCategoryTick({
  x,
  y,
  payload,
  maxChars = 24,
}: {
  x?: number;
  y?: number;
  payload?: { value: string };
  maxChars?: number;
}) {
  const full = String(payload?.value ?? "");
  // "(Individual)" -> "(1:1)" buys ~8 characters, so the level/number that tells two courses apart survives
  const short = full.replace(/\(Individual\)/i, "(1:1)");
  const text = short.length > maxChars ? `${short.slice(0, maxChars - 1).trimEnd()}…` : short;
  return (
    <text x={x} y={y} dy={4} textAnchor="end" fontSize={11} fill="hsl(var(--muted-foreground))">
      <title>{full}</title>
      {text}
    </text>
  );
}

export default function AdminDashboard() {
  const [more, setMore] = useState(false);
  const usingApi = apiEnabled();
  const todayKey = usingApi ? localDateKey(new Date()) : TODAY;
  const { data: apiSessions, loading: sessionsLoading, error: sessionsError, reload: reloadSessions } = useApiData<ClassSession[]>(
    () => listSessions(todayWindow()).then((items) => items.map(toFrontendSession)),
    []
  );
  const todaySessions = useMemo(
    () =>
      (usingApi ? apiSessions : SESSIONS)
        .filter((s) => s.date === todayKey)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [usingApi, apiSessions, todayKey]
  );
  // Live aggregates replace the mock KPI block and charts when the API is configured
  const { data: dashboard, loading: dashboardLoading, error: dashboardError } = useApiData(
    () =>
      getDashboardSummary().then((s) => ({
        kpis: {
          totalStudents: s.totalStudents,
          activeStudents: s.activeStudents,
          // revenueCollected is every rupee ever paid (all-time); the trend's last point is this calendar month.
          revenueThisMonth: s.revenueTrend.at(-1)?.revenue ?? 0,
          revenueGrowth: 0,
          enrollments: s.totalEnrollments,
          conversionRate: s.conversionRatePercent,
          teacherUtilization: s.teacherUtilizationSessionsPerTeacher,
          // No attendance aggregate endpoint yet — 0, never the demo numbers
          attendanceRate: 0,
          renewalRate: s.renewalRatePercent,
          refundRate: s.refundRatePercent,
          batchOccupancy: s.batchOccupancyPercent,
        },
        departmentRevenue: s.revenueByDepartment.map((d, i) => ({
          department: d.name,
          value: d.revenue,
          color: CHART_PALETTE[(i + 3) % CHART_PALETTE.length],
        })),
        courseRevenue: s.revenueByCourse.map((c) => ({ course: c.name, revenue: c.revenue })),
        enrollmentFunnel: s.enrollmentFunnel,
        attendanceTrend: s.weeklyAttendanceTrend,
        batchOccupancyByCourse: s.batchOccupancyByCourse,
      })),
    {
      kpis: ADMIN_KPIS,
      departmentRevenue: DEPARTMENT_REVENUE,
      courseRevenue: COURSE_REVENUE,
      enrollmentFunnel: ENROLLMENT_FUNNEL,
      attendanceTrend: ATTENDANCE_TREND,
      batchOccupancyByCourse: BATCH_OCCUPANCY_BY_COURSE,
    },
    { kpis: ZERO_KPIS, departmentRevenue: [], courseRevenue: [], enrollmentFunnel: [], attendanceTrend: [], batchOccupancyByCourse: [] }
  );
  const { kpis, departmentRevenue, courseRevenue, enrollmentFunnel, attendanceTrend, batchOccupancyByCourse } = dashboard;
  const sessionsKnown = !sessionsLoading && !sessionsError;
  // Course names are long; on phones the label column has to stay narrow so the bars keep some room.
  const narrow = typeof window !== "undefined" && window.matchMedia("(max-width: 639px)").matches;
  // No per-teacher breakdown endpoint yet (only the aggregate sessions-per-teacher
  // KPI above) — empty chart in API mode.
  const teacherUtilization = usingApi ? [] : TEACHER_UTILIZATION;

  return (
    <div>
      <PayoutApprovalsBanner />
      <DashboardOverview
        todaySessions={sessionsKnown ? todaySessions : null}
        sessionsError={sessionsLoading ? null : sessionsError}
        onRetrySessions={reloadSessions}
      />

      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <Button variant="outline" aria-expanded={more} onClick={() => setMore((open) => !open)}>
          {more ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          {more ? "Hide more numbers" : "Show more numbers"}
        </Button>
        <PersonalMeetingButton />
      </div>

      {more && (<>
      {/* KPI row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 min-[1360px]:grid-cols-5">
        <KpiCard
          // totalEnrollments is the count of currently ACTIVE enrollments, not ones started recently.
          label="Active Enrollments"
          value={formatNumber(kpis.enrollments)}
          icon={GraduationCap}
          tone="primary"
          trend={usingApi ? undefined : { value: 4.1, label: "vs last month" }}
          loading={dashboardLoading}
          error={dashboardError}
        />
        <KpiCard
          label="Conversion Rate"
          value={formatPercent(kpis.conversionRate)}
          icon={TrendingUp}
          tone="success"
          trend={usingApi ? undefined : { value: 2.4, label: "vs last month" }}
          loading={dashboardLoading}
          error={dashboardError}
        />
        <KpiCard
          // With the API this figure is completed sessions per active teacher over the last 30 days (a
          // count, e.g. 39), not a percentage -- formatting it as "39%" misreported it.
          label={usingApi ? "Sessions per Teacher" : "Teacher Utilization"}
          value={usingApi ? formatNumber(kpis.teacherUtilization) : formatPercent(kpis.teacherUtilization)}
          detail={usingApi ? "completed, last 30 days" : undefined}
          icon={ClipboardCheck}
          tone="primary"
          trend={usingApi ? undefined : { value: -1.2, label: "vs last month" }}
          loading={dashboardLoading}
          error={dashboardError}
        />
        <KpiCard
          label="Attendance Rate"
          // There is no attendance aggregate in the dashboard API yet, so the value is a placeholder 0;
          // showing "0%" reads as "nobody attends" -- show a dash and say why instead.
          value={usingApi ? "—" : formatPercent(kpis.attendanceRate)}
          detail={usingApi ? "not available yet" : undefined}
          icon={CalendarCheck2}
          tone="success"
          trend={usingApi ? undefined : { value: 1.5, label: "vs last month" }}
          loading={dashboardLoading}
          error={dashboardError}
        />
        <KpiCard
          label="Renewal Rate"
          value={formatPercent(kpis.renewalRate)}
          icon={RefreshCw}
          tone="success"
          trend={usingApi ? undefined : { value: -0.8, label: "vs last month" }}
          loading={dashboardLoading}
          error={dashboardError}
        />
        <KpiCard
          label="Refund Rate"
          value={formatPercent(kpis.refundRate, 1)}
          icon={Undo2}
          tone="destructive"
          trend={usingApi ? undefined : { value: 0.4, label: "vs last month" }}
          loading={dashboardLoading}
          error={dashboardError}
        />
        <KpiCard
          label="Batch Occupancy"
          value={formatPercent(kpis.batchOccupancy)}
          icon={LayoutGrid}
          tone="neutral"
          trend={usingApi ? undefined : { value: 2.9, label: "vs last month" }}
          loading={dashboardLoading}
          error={dashboardError}
        />
      </div>

      <MonthlyNumbersPanel />

      {/* Charts grid */}
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <ChartCard
          title="Department Revenue"
          description="Share of revenue by department"
          loading={dashboardLoading}
          error={dashboardError}
          empty={departmentRevenue.every((d) => !d.value)}
          emptyMessage="No revenue collected yet."
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={departmentRevenue}
                dataKey="value"
                nameKey="department"
                innerRadius={62}
                outerRadius={92}
                paddingAngle={3}
                strokeWidth={0}
              >
                {departmentRevenue.map((d) => (
                  <Cell key={d.department} fill={d.color} />
                ))}
              </Pie>
              <RTooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))", fontSize: 12 }} />
              <Legend
                verticalAlign="bottom"
                height={36}
                formatter={(value: string) => <span className="text-xs font-medium text-foreground">{value}</span>}
              />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Course Revenue"
          description="Collected revenue by course, all time"
          loading={dashboardLoading}
          error={dashboardError}
          empty={courseRevenue.length === 0}
          emptyMessage="No revenue collected yet."
          height={Math.max(280, courseRevenue.length * 30 + 40)}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={courseRevenue} layout="vertical" margin={{ left: 0, right: 24, top: 8, bottom: 0 }} barCategoryGap={6}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
              <XAxis type="number" tickLine={false} axisLine={false} fontSize={12} tickFormatter={formatCurrencyAxisTick} />
              <YAxis type="category" dataKey="course" tickLine={false} axisLine={false} width={narrow ? 150 : 224} interval={0} tick={<TruncatedCategoryTick maxChars={narrow ? 21 : 33} />} />
              <RTooltip formatter={(value: number) => formatCurrency(value)} contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))", fontSize: 12 }} />
              <Bar dataKey="revenue" radius={[0, 6, 6, 0]} maxBarSize={22}>
                {courseRevenue.map((_, i) => (
                  <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Enrollment Funnel"
          description="Demo to enrollment conversion, this quarter"
          loading={dashboardLoading}
          error={dashboardError}
          empty={enrollmentFunnel.every((stage) => !stage.value)}
          emptyMessage="No demos booked this quarter yet."
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={enrollmentFunnel} layout="vertical" margin={{ left: 8, right: 24, top: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
              <XAxis type="number" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis type="category" dataKey="stage" tickLine={false} axisLine={false} fontSize={12} width={104} />
              <RTooltip formatter={(value: number) => [formatNumber(value), "Count"]} cursor={{ fill: "hsl(var(--muted))", opacity: 0.5 }} contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))", fontSize: 12 }} />
              <Bar dataKey="value" radius={[0, 6, 6, 0]} maxBarSize={22}>
                {enrollmentFunnel.map((_, i) => (
                  <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Teacher Utilization"
          description="Sessions delivered vs. capacity, by teacher"
          empty={teacherUtilization.length === 0}
          emptyMessage={usingApi ? "Per-teacher utilization isn't available yet." : "No data yet."}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={teacherUtilization} margin={{ left: -12, right: 12, top: 8, bottom: 24 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis
                dataKey="teacher"
                tickLine={false}
                axisLine={false}
                fontSize={10}
                interval={teacherUtilization.length > 12 ? Math.ceil(teacherUtilization.length / 12) - 1 : 0}
                angle={-90}
                textAnchor="end"
                height={70}
              />
              {/* width bumped 40->48: at 40 the chart's -12 left margin pushed "100%"/"75%" tick
                  labels partly past x=0, clipping their leading digit (e.g. "100%" rendered as "0%"). */}
              <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={(v) => `${v}%`} width={54} />
              <RTooltip formatter={(value: number) => [`${value}%`, "Utilization"]} contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))", fontSize: 12 }} />
              <Bar dataKey="utilization" radius={[6, 6, 0, 0]} maxBarSize={36}>
                {teacherUtilization.map((_, i) => (
                  <Cell key={i} fill={CHART_PALETTE[(i + 2) % CHART_PALETTE.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Attendance Trend"
          description="Weekly attendance rate, this month"
          loading={dashboardLoading}
          error={dashboardError}
          empty={attendanceTrend.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={attendanceTrend} margin={{ left: -12, right: 12, top: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="week" tickLine={false} axisLine={false} fontSize={12} />
              {/* From 0, so a week under 80% is still on the chart. */}
              <YAxis domain={[0, 100]} tickLine={false} axisLine={false} fontSize={12} tickFormatter={(v) => `${v}%`} width={54} />
              <RTooltip formatter={(value: number) => [`${value}%`, "Attendance"]} contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))", fontSize: 12 }} />
              <Line type="monotone" dataKey="attendance" stroke={CHART_PALETTE[1]} strokeWidth={2.5} dot={{ r: 4, fill: CHART_PALETTE[1] }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Batch Occupancy by Course"
          description="Fill rate across active batches"
          className="lg:col-span-2"
          loading={dashboardLoading}
          error={dashboardError}
          empty={batchOccupancyByCourse.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={batchOccupancyByCourse} margin={{ left: -12, right: 12, top: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
              <XAxis dataKey="course" tickLine={false} axisLine={false} fontSize={12} />
              <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={(v) => `${v}%`} width={54} />
              <RTooltip formatter={(value: number) => [`${value}%`, "Occupancy"]} contentStyle={{ borderRadius: 12, border: "1px solid hsl(var(--border))", fontSize: 12 }} />
              <Bar dataKey="occupancy" radius={[6, 6, 0, 0]} maxBarSize={40}>
                {batchOccupancyByCourse.map((_, i) => (
                  <Cell key={i} fill={CHART_PALETTE[(i + 4) % CHART_PALETTE.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      </>)}
    </div>
  );
}
