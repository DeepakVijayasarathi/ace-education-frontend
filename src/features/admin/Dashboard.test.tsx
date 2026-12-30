import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getBusinessOverview, getDashboardSummary } from "@/api/reports";
import { demoBusinessOverview } from "@/data/businessOverview";
import { listSessions } from "@/api/sessions";
import { ApiError } from "@/lib/api";
import AdminDashboard from "./Dashboard";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
}));
vi.mock("@/state/session", () => ({ useSession: () => ({ userName: "Test Admin" }) }));
vi.mock("@/api/reports", () => ({ getDashboardSummary: vi.fn(), getBusinessOverview: vi.fn() }));
vi.mock("@/api/sessions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/sessions")>()),
  listSessions: vi.fn(),
}));
vi.mock("@/components/PayoutApprovalsBanner", () => ({ PayoutApprovalsBanner: () => null }));
vi.mock("@/components/MonthlyNumbersPanel", () => ({ MonthlyNumbersPanel: () => null }));
vi.mock("@/components/PersonalMeetingButton", () => ({ PersonalMeetingButton: () => null }));

const summary = {
  totalStudents: 42,
  activeStudents: 40,
  totalEnrollments: 41,
  conversionRatePercent: 50,
  teacherUtilizationSessionsPerTeacher: 12,
  renewalRatePercent: 90,
  refundRatePercent: 1,
  batchOccupancyPercent: 70,
  revenueTrend: [{ month: "Dec", revenue: 5000 }],
  revenueByDepartment: [],
  revenueByCourse: [],
  enrollmentFunnel: [],
  weeklyAttendanceTrend: [],
  batchOccupancyByCourse: [],
};

/** A tile at the top; its accessible name starts with its label. */
const tile = (name: string) => screen.getByRole("link", { name: new RegExp(`^${name}`) });

beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduced-motion"), addEventListener() {}, removeEventListener() {} }));
  // The charts need one and jsdom has none.
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.mocked(getDashboardSummary).mockReset().mockResolvedValue(summary as never);
  vi.mocked(getBusinessOverview).mockReset().mockResolvedValue({ ...demoBusinessOverview(), totalStudents: 42, revenueThisMonth: 5000 });
  vi.mocked(listSessions).mockReset().mockResolvedValue([]);
});

const renderPage = () => render(<MemoryRouter><AdminDashboard /></MemoryRouter>);

describe("admin home figures", () => {
  it("shows dashes, not zeros, when the figures fail, and recovers on Retry", async () => {
    vi.mocked(getBusinessOverview).mockRejectedValueOnce(new ApiError(500, "Server is down."));
    renderPage();
    const alert = (await screen.findByText(/load the business figures/)).closest<HTMLElement>("[role=alert]")!;
    expect(tile("Total Students")).toHaveTextContent("Total Students—");
    expect(tile("Revenue This Month")).toHaveTextContent("Revenue This Month—");
    expect(screen.queryByText("₹0")).not.toBeInTheDocument();
    expect(screen.queryByText("0")).not.toBeInTheDocument();

    await userEvent.click(within(alert).getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(tile("Total Students")).toHaveTextContent("42"));
    expect(tile("Revenue This Month")).toHaveTextContent("₹5,000");
    expect(screen.queryByText(/load the business figures/)).not.toBeInTheDocument();
  });

  it("shows the client's sections, and asks for a target when none is set", async () => {
    vi.mocked(getBusinessOverview).mockResolvedValue({ ...demoBusinessOverview(), monthlyTarget: null, revenueGrowthPercent: null });
    renderPage();
    expect(await screen.findByRole("link", { name: "Set a target" })).toHaveAttribute("href", "/admin/settings");
    for (const name of [/Revenue Performance/, /Admissions Pipeline/, /Course Performance/, /Teacher Overview/, /Student Retention/, /Attention Required/, /Key Insights/, /Quick Actions/])
      expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    expect(screen.getByText("62 students nearing completion")).toBeInTheDocument();
    expect(screen.queryByText(/last month/)).not.toBeInTheDocument();
  });

  it("keeps the older figures behind a button", async () => {
    renderPage();
    expect(screen.queryByText("Refund Rate")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show more numbers" }));
    expect(await screen.findByText("Refund Rate")).toBeInTheDocument();
  });

  it("never claims an empty day when today's classes fail, and recovers on Retry", async () => {
    vi.mocked(listSessions).mockRejectedValueOnce(new ApiError(500, "Server is down."));
    renderPage();
    const alert = (await screen.findByText(/load today's classes/)).closest<HTMLElement>("[role=alert]")!;
    expect(screen.queryByText("No classes scheduled today.")).not.toBeInTheDocument();

    await userEvent.click(within(alert).getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("No classes scheduled today.")).toBeInTheDocument();
  });

  it("shows dashes and no empty-day claim while still loading", () => {
    vi.mocked(getBusinessOverview).mockReturnValue(new Promise(() => {}));
    vi.mocked(listSessions).mockReturnValue(new Promise(() => {}));
    renderPage();
    expect(tile("Total Students")).toHaveTextContent("Total Students—");
    expect(screen.getByText("Loading today's classes…")).toBeInTheDocument();
    expect(screen.queryByText("No classes scheduled today.")).not.toBeInTheDocument();
  });
});
