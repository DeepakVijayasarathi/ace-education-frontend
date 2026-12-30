import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { apiFetch } from "@/lib/api";
import TeacherLeave from "./Leave";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
  apiFetch: vi.fn(),
}));

const now = "2026-12-10T10:00:00Z";
const startAtUtc = "2026-12-10T11:50:00Z";
const endAtUtc = "2026-12-10T12:25:00Z";
const reason = "Urgent family leave";
const fetchApi = vi.mocked(apiFetch<unknown>);

function mockLeaveApi(remaining: number, status: "Pending" | "Approved", failFirst = false) {
  let submitted = false;
  fetchApi.mockImplementation(async (path) => {
    if (path.startsWith("/api/sessions/mine?")) {
      return [{
        id: "class-1",
        batchName: "Reading class",
        type: "Regular",
        status: "Scheduled",
        scheduledStartAtUtc: startAtUtc,
        scheduledEndAtUtc: endAtUtc,
      }];
    }
    if (path === "/api/leave-requests/mine") return [];
    if (path === "/api/leave-requests/mine/allowance") {
      return { monthlyAllowance: 1, usedThisMonth: 1 - remaining, remaining };
    }
    if (path === "/api/leave-requests") {
      if (failFirst && !submitted) {
        submitted = true;
        throw new Error("The request could not be saved. Please retry.");
      }
      return {
        id: "leave-1",
        startAtUtc,
        endAtUtc,
        reason,
        status,
        createdAtUtc: now,
        affectedSessionCount: 1,
        isClassWise: true,
        sessions: [],
      };
    }
    throw new Error(`Unexpected API request: ${path}`);
  });
}

describe("Teacher specific-class leave", () => {
  beforeEach(() => {
    vi.setSystemTime(new Date(now));
    vi.stubGlobal("ResizeObserver", class {
      observe() {}
      disconnect() {}
    });
    fetchApi.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it.each([
    { remaining: 0, status: "Pending", button: "Submit Leave Request for Approval", confirmation: /needs admin approval first/ },
    { remaining: 1, status: "Approved", button: "Cancel Selected Classes", confirmation: /auto-approved within your monthly allowance/ },
  ] as const)("submits with $remaining remaining and shows $status", async ({ remaining, status, button, confirmation }) => {
    const failFirst = remaining === 0;
    mockLeaveApi(remaining, status, failFirst);
    const user = userEvent.setup();
    render(<TeacherLeave />);

    await user.click(screen.getByRole("tab", { name: "Specific Classes" }));
    fireEvent.change(screen.getByLabelText(/Class date/), { target: { value: "2026-12-10" } });
    const selectedClass = await screen.findByRole("checkbox", { name: /Reading class/ });
    await user.click(selectedClass);
    const reasonInput = screen.getByRole("textbox", { name: /Reason/ });
    await user.type(reasonInput, reason);

    const submit = screen.getByRole("button", { name: button });
    expect(submit).toBeEnabled();
    await user.click(submit);
    if (failFirst) {
      expect(await screen.findByRole("alert")).toHaveTextContent("The request could not be saved. Please retry.");
      expect(selectedClass).toBeChecked();
      expect(reasonInput).toHaveValue(reason);
      await user.click(submit);
    }
    expect(await screen.findByText(confirmation)).toBeInTheDocument();
    const submissions = fetchApi.mock.calls.filter(([path]) => path === "/api/leave-requests");
    expect(submissions).toHaveLength(failFirst ? 2 : 1);
    for (const [, options] of submissions) {
      expect(options).toEqual({ method: "POST", body: JSON.stringify({ sessionIds: ["class-1"], reason }) });
    }
  });
});
