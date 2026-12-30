import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ApiError, apiFetch } from "@/lib/api";
import { submitEnrollmentForm } from "@/api/parentPortal";
import ParentEnrollment from "./Enrollment";
import ParentAddChild from "./AddChild";
import { fillFromAnswers, resubmitPath } from "./enrollmentPrefill";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
  apiFetch: vi.fn(),
}));

const session = vi.hoisted(() => ({
  activeChildId: "c-aarav",
  userName: "Rhea Kapoor",
  children: [{ id: "c-aarav", name: "Aarav Kapoor", enrollmentComplete: true }] as { id: string; name: string; enrollmentComplete: boolean }[],
  childrenLoading: false,
  childrenError: null as string | null,
  reloadChildren: vi.fn(),
  setActiveChildId: vi.fn(),
  markEnrollmentComplete: vi.fn(),
}));
vi.mock("@/state/session", () => ({ useSession: () => session }));

// The checkbox measures itself, which jsdom can't do.
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
);

const fetchApi = vi.mocked(apiFetch<unknown>);

const ANSWERS = {
  childName: "Kabir Kapoor",
  dob: new Date(Date.now() - 7 * 366 * 86_400_000).toISOString().slice(0, 10),
  grade: "Grade 1",
  gender: "male",
  schoolName: "Green Valley School",
  parentName: "Rhea Kapoor",
  relationship: "mother",
  parentPhone: "9876543210",
  emergencyContactName: "Dev Kapoor",
  emergencyContactPhone: "9876500000",
  courseInterest: "course-1",
  batchType: "individual",
  daysPerWeek: 1,
  preferredDays: ["Mon"],
  dayTimes: { Mon: "16:00" },
  startDate: "2099-01-05",
  consent: true,
};

function mockApi(forms: unknown[] = []) {
  fetchApi.mockImplementation(async (path, init) => {
    if (path === "/api/enrollment-forms/mine") return forms;
    if (path === "/api/enrollment-forms" && init?.method === "POST") return {};
    if (path === "/api/parent-portal/dashboard") return { children: [] };
    if (/course/.test(path)) return [{ id: "course-1", name: "Phonics", type: "Individual", isActive: true }];
    if (path.startsWith("/api/account")) return { fullName: "Rhea Kapoor", phone: "", email: "" };
    return [];
  });
}

const rejected = (childId: string | null) => ({
  id: "form-1",
  childId,
  status: "Rejected",
  submittedAtUtc: "2026-12-01T00:00:00Z",
  formDataJson: JSON.stringify(ANSWERS),
});

const open = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <ParentEnrollment />
    </MemoryRouter>
  );

const posted = () =>
  fetchApi.mock.calls.filter(([path, init]) => path === "/api/enrollment-forms" && init?.method === "POST").map(([, init]) => JSON.parse(String(init!.body)));

async function resubmit() {
  fireEvent.click(screen.getByRole("button", { name: /Next/ }));
  await screen.findByLabelText(/Parent \/ guardian name/);
  fireEvent.click(screen.getByRole("button", { name: /Next/ }));
  const consent = await screen.findByRole("checkbox");
  expect(consent).not.toBeChecked();
  fireEvent.click(consent);
  fireEvent.click(screen.getByRole("button", { name: /Submit/ }));
  await waitFor(() => expect(posted()).toHaveLength(1));
}

describe("Enrollment form", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    session.children = [{ id: "c-aarav", name: "Aarav Kapoor", enrollmentComplete: true }];
    session.childrenError = null;
    mockApi();
  });

  it("opens blank for a new child even when another child is selected", async () => {
    open("/parent/enrollment");
    expect(await screen.findByRole("heading", { name: "Enrol a New Child" })).toBeInTheDocument();
    expect(screen.getByLabelText(/Student's full name/)).toHaveValue("");
    expect(screen.queryByText(/Aarav/)).not.toBeInTheDocument();
  });

  it("uses the child named in the link", async () => {
    open("/parent/enrollment?childId=c-aarav");
    expect(await screen.findByRole("heading", { name: "Share Aarav's Class Preferences" })).toBeInTheDocument();
    expect(screen.getByLabelText(/Student's full name/)).toHaveValue("Aarav Kapoor");
  });

  it("offers Retry instead of a blank form when the named child could not be loaded", () => {
    session.children = [];
    session.childrenError = "No connection";
    open("/parent/enrollment?childId=c-aarav");
    expect(screen.queryByLabelText(/Student's full name/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(session.reloadChildren).toHaveBeenCalled();
  });

  it("resubmits a new child's form filled in, asks for consent again and marks no other child enrolled", async () => {
    mockApi([rejected(null)]);
    open("/parent/enrollment?formId=form-1");
    await waitFor(() => expect(screen.getByLabelText(/Student's full name/)).toHaveValue("Kabir Kapoor"));
    expect(screen.getByLabelText(/Current school/)).toHaveValue("Green Valley School");
    await resubmit();

    expect(posted()[0].childId).toBeUndefined();
    expect(posted()[0].formId).toBe("form-1");
    expect(JSON.parse(posted()[0].formDataJson)).toMatchObject({ childName: "Kabir Kapoor", dayTimes: { Mon: "16:00" }, consent: true });
    expect(await screen.findByText(/enrollment has been sent/)).toBeInTheDocument();
    expect(session.markEnrollmentComplete).not.toHaveBeenCalled();
    expect(session.setActiveChildId).not.toHaveBeenCalled();
  });

  it("keeps an existing child's id when resubmitting", async () => {
    mockApi([rejected("c-aarav")]);
    open("/parent/enrollment?childId=c-aarav&formId=form-1");
    await waitFor(() => expect(screen.getByLabelText(/Current school/)).toHaveValue("Green Valley School"));
    await resubmit();
    expect(posted()[0]).toMatchObject({ childId: "c-aarav", formId: "form-1" });
    await waitFor(() => expect(session.markEnrollmentComplete).toHaveBeenCalledWith("c-aarav"));
  });

  it("sends no formId unless one is given", async () => {
    await submitEnrollmentForm({ childName: "Aarav Kapoor" }, "c-aarav");
    expect(posted()[0]).not.toHaveProperty("formId");
  });

  it("shows the server's message and keeps the answers when the resubmit is refused", async () => {
    mockApi([rejected(null)]);
    const answer = fetchApi.getMockImplementation()!;
    fetchApi.mockImplementation(async (path, init) => {
      if (init?.method === "POST") throw new ApiError(409, "This form has already been resubmitted.");
      return answer(path, init);
    });
    open("/parent/enrollment?formId=form-1");
    await waitFor(() => expect(screen.getByLabelText(/Student's full name/)).toHaveValue("Kabir Kapoor"));
    await resubmit();
    expect(await screen.findByText("This form has already been resubmitted.")).toBeInTheDocument();
    expect(screen.getByRole("checkbox")).toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: /Back/ }));
    fireEvent.click(screen.getByRole("button", { name: /Back/ }));
    expect(screen.getByLabelText(/Student's full name/)).toHaveValue("Kabir Kapoor");
  });

  it("links Edit & resubmit to that submission", async () => {
    expect(resubmitPath({ id: "f 1", childId: "c-1" })).toBe("/parent/enrollment?childId=c-1&formId=f+1");
    mockApi([rejected(null)]);
    render(
      <MemoryRouter>
        <ParentAddChild />
      </MemoryRouter>
    );
    expect(await screen.findByRole("link", { name: /Edit & resubmit/ })).toHaveAttribute("href", "/parent/enrollment?formId=form-1");
  });

  it("shows saved class times on the parent's current clock", () => {
    const blank = { childName: "", daysPerWeek: null, preferredDays: [], dayTimes: {}, consent: true };
    const answers = { daysPerWeek: 1, preferredDays: ["Mon"], dayTimes: { Mon: "16:00,17:00" }, timeZoneId: "Asia/Kolkata" };
    expect(fillFromAnswers(blank, answers, "Asia/Dubai")).toMatchObject({ dayTimes: { Mon: "14:30,15:30" }, consent: false });
  });
});
