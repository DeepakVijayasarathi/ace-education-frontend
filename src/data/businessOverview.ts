import type { ApiBusinessOverview } from "@/api/reports";

const TREND = [198000, 215000, 208000, 231000, 226000, 240000, 252000, 285000, 335000, 315000, 412000, 486200];

/** Demo mode only: sample figures, with the last month on the chart always being the current one. */
export function demoBusinessOverview(): ApiBusinessOverview {
  const now = new Date();
  return {
    totalStudents: 312,
    totalStudentsGrowthPercent: 12,
    activeStudents: 286,
    activeStudentsGrowthPercent: 8,
    revenueThisMonth: 486200,
    revenueGrowthPercent: 18,
    pendingFees: 114800,
    monthlyTarget: 600000,
    revenueTrend: TREND.map((revenue, i) => ({
      month: new Date(now.getFullYear(), now.getMonth() - (TREND.length - 1) + i, 1).toLocaleString("en-GB", { month: "short" }),
      revenue,
    })),
    admissions: { newEnquiries: 68, followUpsDue: 24, demoClasses: 36, admissionsClosed: 22, conversionRatePercent: 32 },
    courses: [
      { name: "Phonics", activeStudents: 104, revenue: 172800 },
      { name: "Grammar", activeStudents: 56, revenue: 78400 },
      { name: "Maths", activeStudents: 38, revenue: 52500 },
      { name: "Creative Writing", activeStudents: 32, revenue: 49600 },
      { name: "Public Speaking", activeStudents: 28, revenue: 46900 },
      { name: "Hindi", activeStudents: 18, revenue: 26000 },
    ],
    teachers: { activeTeachers: 24, classesConducted: 892, attendancePercent: 96, paymentsPayable: 268800 },
    retention: { newStudents: 28, coursesCompleted: 34, dueForRenewal: 62, discontinued: 6 },
    attention: { feeReminders: 22, missedClasses: 8, courseRenewals: 62, parentFeedback: 18 },
  };
}
