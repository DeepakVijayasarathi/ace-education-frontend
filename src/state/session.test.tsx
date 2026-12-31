import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { apiFetch } from "@/lib/api";
import ParentDashboard from "@/features/parent/Dashboard";
import ParentRecordings from "@/features/parent/Recordings";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SessionProvider } from "./session";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
  apiFetch: vi.fn(),
}));

const fetchApi = vi.mocked(apiFetch<unknown>);
const CHILD = { id: "c-1", firstName: "Asha", lastName: "Rao", isActive: true };

const show = (page: React.ReactNode) =>
  render(
    <SessionProvider>
      <MemoryRouter>
        <TooltipProvider>{page}</TooltipProvider>
      </MemoryRouter>
    </SessionProvider>
  );

describe("loading a parent's children", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem("trn.role", "student");
    fetchApi.mockReset();
  });

  it("shows an error with Retry, not the no-record message, and recovers", async () => {
    let failing = true;
    fetchApi.mockImplementation(async (path) => {
      if (path !== "/api/parent-portal/children") return [];
      if (failing) throw new Error("Failed to fetch");
      return [CHILD];
    });
    show(<ParentRecordings />);

    expect(await screen.findByText("Couldn't load your details")).toBeInTheDocument();
    expect(screen.queryByText("Your student record isn't ready yet")).not.toBeInTheDocument();

    failing = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("No recordings yet")).toBeInTheDocument();
    expect(screen.queryByText("Couldn't load your details")).not.toBeInTheDocument();
  });

  it("tells failed classes and invoices apart from having none on the dashboard", async () => {
    fetchApi.mockImplementation(async (path) => {
      if (path === "/api/parent-portal/children") return [CHILD];
      if (path === "/api/parent-portal/dashboard") {
        return {
          enrollmentFormCompleted: true,
          children: [{ childId: "c-1", name: "Asha Rao", academicLevel: null, classesCompleted: 1, classesRemaining: 2, attendancePercent: null, feeStatus: "due" }],
        };
      }
      if (/schedule\?|invoices/.test(path)) throw new Error("Failed to fetch");
      return [];
    });
    show(<ParentDashboard />);

    expect(await screen.findByText("Couldn't load classes")).toBeInTheDocument();
    expect(screen.getByText(/Couldn't load your invoices/)).toBeInTheDocument();
    expect(screen.queryByText("No upcoming classes")).not.toBeInTheDocument();
  });
});
