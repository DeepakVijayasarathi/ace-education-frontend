import { beforeEach, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { apiFetch } from "@/lib/api";
import Availability from "./Availability";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
  apiFetch: vi.fn(),
}));
let role = "admin";
vi.mock("@/state/session", () => ({ useSession: () => ({ role, hasPermission: () => true }) }));

const fetchApi = vi.mocked(apiFetch<unknown>);
const hours = [{ day: 1, from: "10:00", to: "12:00" }];
beforeEach(() => {
  role = "admin";
  fetchApi.mockReset();
  fetchApi.mockImplementation((path) => {
    const p = String(path);
    if (p.includes("/users/teachers")) return Promise.resolve([{ teacherProfileId: "t1", userId: "u1", fullName: "Disha Shah", departmentId: null, departmentName: "Phonics" }]);
    if (p.endsWith("/teacher-details")) return Promise.resolve([{ id: "d1", teacherProfileId: "t1", fullName: "Disha Shah", workingHours: hours }, { id: "d2", teacherProfileId: null, fullName: "Asha Rao", workingHours: hours }]);
    if (p.endsWith("/teacher-details/d1"))
      return Promise.resolve({ id: "d1", teacherProfileId: "t1", fullName: "Disha Shah", workingHours: hours, phone: "+919800000000", guardianName: null, city: "Pune", postalAddress: "1 Test Road", aadhaarNumber: "234567890124", aadhaarFileName: "card.pdf", submittedAtUtc: "2026-12-27T00:00:00Z" });
    return Promise.resolve([]);
  });
});
const show = () => render(<MemoryRouter><Availability /></MemoryRouter>);

it("opens the calendar on the first click and the personal details on the next", async () => {
  show();
  expect(await screen.findByRole("button", { name: /Asha Rao/ })).toHaveTextContent("No login yet");
  await userEvent.click(screen.getByRole("button", { name: /Disha Shah/ }));
  expect(await screen.findByText("Disha Shah's calendar")).toBeInTheDocument();
  expect((await screen.findAllByText("Available")).length).toBeGreaterThan(0);
  await userEvent.click(screen.getByRole("button", { name: "Personal details" }));
  expect(await screen.findByText("Pune")).toBeInTheDocument();
  expect(screen.getByText("2345 6789 0124")).toBeInTheDocument();
});

it("never offers personal details or the form link to other office roles", async () => {
  role = "coordinator";
  show();
  await userEvent.click(await screen.findByRole("button", { name: /Disha Shah/ }));
  expect(await screen.findByText("Disha Shah's calendar")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Personal details" })).toBeNull();
  expect(screen.queryByText("Teacher form link")).toBeNull();
});
