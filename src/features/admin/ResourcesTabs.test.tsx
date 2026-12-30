import { beforeEach, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ApiError, apiFetch } from "@/lib/api";
import Resources from "./Resources";
import StaffAttendance from "./StaffAttendance";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
  apiFetch: vi.fn(),
}));
vi.mock("@/state/session", () => ({ useSession: () => ({ hasPermission: () => true }) }));

const fetchApi = vi.mocked(apiFetch<unknown>);
// jsdom has no ResizeObserver; DataTable uses one for its scroll shadow.
vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
beforeEach(() => {
  fetchApi.mockReset();
});
const show = (page: React.ReactNode) => render(<MemoryRouter><TooltipProvider>{page}</TooltipProvider></MemoryRouter>);

it("shows a friendly empty library", async () => {
  fetchApi.mockResolvedValue([]);
  const { container } = show(<Resources />);
  expect(await screen.findByText("Nothing here yet")).toBeInTheDocument();
  expect(container.querySelector(".empty-state")).not.toBeNull();
});

it("shows one box per course, and files and upload only inside a box", async () => {
  const folder = (id: string, name: string) => ({ id, name, description: null, parentFolderId: null, fileCount: 0, subfolderCount: 0, sharedParentCount: 0, sharedBatchCount: 0, createdAtUtc: "2026-12-27T00:00:00Z" });
  fetchApi.mockImplementation((path) => Promise.resolve(String(path).includes("folder") ? [folder("1", "Grammar"), folder("2", "Maths")] : []));
  show(<Resources />);
  expect(await screen.findByText("Maths")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Upload Here" })).toBeNull();
  await userEvent.click(screen.getByText("Grammar"));
  expect(screen.getByRole("button", { name: "Upload Here" })).toBeInTheDocument();
  expect(screen.queryByText("Maths")).toBeNull();
  expect(screen.getByText("No files here yet")).toBeInTheDocument();
});

it("shows a failed library as an error with Retry, not as empty", async () => {
  fetchApi.mockRejectedValue(new ApiError(500, "Server is down."));
  const { container } = show(<Resources />);
  expect(await screen.findByText("Couldn't load your resources")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  expect(container.querySelector(".empty-state")).toBeNull();
});

it("switches staff attendance between the day and the month", async () => {
  fetchApi.mockResolvedValue([]);
  show(<StaffAttendance />);
  expect(screen.getByRole("tab", { name: "Daily mark" })).toHaveAttribute("aria-selected", "true");
  await userEvent.click(screen.getByRole("tab", { name: "Monthly summary" }));
  expect(screen.getByLabelText("Month")).toBeInTheDocument();
});
