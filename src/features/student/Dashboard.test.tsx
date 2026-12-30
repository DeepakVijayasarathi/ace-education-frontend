import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { apiFetch } from "@/lib/api";
import { TooltipProvider } from "@/components/ui/tooltip";
import StudentDashboard from "./Dashboard";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
  apiFetch: vi.fn(),
}));

const asha = { id: "c-asha", name: "Asha Rao", enrollmentComplete: true };
const session = vi.hoisted(() => ({
  activeChildId: "c-asha",
  setActiveChildId: () => {},
  children: [] as { id: string; name: string; enrollmentComplete: boolean }[],
  childrenLoading: false,
  childrenError: null as string | null,
  reloadChildren: vi.fn(),
}));
vi.mock("@/state/session", () => ({ useSession: () => session }));

const fetchApi = vi.mocked(apiFetch<unknown>);

function mockApi(sessions: unknown[], stars: number) {
  fetchApi.mockImplementation(async (path) => {
    if (path === "/api/parent-portal/dashboard") return { children: [] };
    if (path.startsWith("/api/parent-portal/schedule")) return sessions;
    if (path === "/api/student-home/c-asha/stars") return { stars, badges: [] };
    return [];
  });
}

const show = () =>
  render(
    <MemoryRouter>
      <TooltipProvider>
        <StudentDashboard />
      </TooltipProvider>
    </MemoryRouter>
  );

describe("Student screen", () => {
  beforeEach(() => {
    fetchApi.mockReset();
    session.children = [asha];
    session.childrenError = null;
  });

  it("offers a retry when the children could not be loaded", () => {
    session.children = [];
    session.childrenError = "Network down";
    show();

    expect(screen.queryByText("No child to show yet")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(session.reloadChildren).toHaveBeenCalled();
  });

  it("says so when there is nothing yet, and links games and results", async () => {
    mockApi([], 0);
    show();

    expect(await screen.findByText(/No class today/)).toBeInTheDocument();
    expect(screen.getByText(/No books or worksheets yet/)).toBeInTheDocument();
    expect(screen.getByText(/Your levels will show here/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /My Games/ })).toHaveAttribute("href", "/student/games");
    expect(screen.getByRole("link", { name: /My Results/ })).toHaveAttribute("href", "/student/results");
  });

  it("shows today's class for this child with a join link, not a sibling's", async () => {
    const session = (id: string, childId: string, batchName: string) => ({
      id,
      batchId: "b",
      batchName,
      type: "Regular",
      status: "Scheduled",
      teacherName: "Ms Devi",
      childIds: [childId],
      scheduledStartAtUtc: new Date().toISOString(),
      scheduledEndAtUtc: new Date(Date.now() + 45 * 60_000).toISOString(),
    });
    mockApi([session("s-other", "c-other", "Sibling maths"), session("s-mine", "c-asha", "Asha phonics")], 4);
    show();

    expect(await screen.findByRole("link", { name: /Join Class/ })).toHaveAttribute("href", "/parent/live/s-mine");
    expect(screen.getByText("Asha phonics")).toBeInTheDocument();
    expect(screen.queryByText("Sibling maths")).not.toBeInTheDocument();
    expect(await screen.findByText("4 ⭐")).toBeInTheDocument();
  });
});
