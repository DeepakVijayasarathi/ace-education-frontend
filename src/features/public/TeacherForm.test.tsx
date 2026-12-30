import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ApiError, apiFetch } from "@/lib/api";
import TeacherForm from "./TeacherForm";

vi.mock("@/lib/api", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/lib/api")>()), apiFetch: vi.fn() }));
vi.mock("@/features/marketing/site", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/marketing/site")>()),
  SiteLayout: ({ children }: { children: React.ReactNode }) => <main>{children}</main>,
}));
const fetchApi = vi.mocked(apiFetch<unknown>);
// jsdom has no ResizeObserver; the checkbox measures itself with one.
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
beforeEach(() => {
  fetchApi.mockReset();
  window.scrollTo = vi.fn() as never;
});
const show = () => render(<MemoryRouter initialEntries={["/teacher-form/abc"]}><Routes><Route path="/teacher-form/:token" element={<TeacherForm />} /></Routes></MemoryRouter>);

it("says so when the link no longer works", async () => {
  fetchApi.mockRejectedValue(new ApiError(404, "This form link is not valid any more."));
  show();
  expect(await screen.findByText("This form link is not valid any more.")).toBeInTheDocument();
  expect(screen.queryByLabelText(/full name/)).toBeNull();
});

it("sends the details, hours and card, and checks them first", async () => {
  fetchApi.mockResolvedValue(undefined);
  show();
  fireEvent.change(await screen.findByLabelText(/Your full name/), { target: { value: "Asha Rao" } });
  fireEvent.change(screen.getByLabelText(/Mobile number/), { target: { value: "9800000000" } });
  fireEvent.change(screen.getByLabelText(/City/), { target: { value: "Pune" } });
  fireEvent.change(screen.getByLabelText(/postal address/), { target: { value: "1 Test Road 411001" } });
  fireEvent.change(screen.getByLabelText(/Aadhaar number/), { target: { value: "2345 6789 0124" } });
  await userEvent.upload(screen.getByLabelText(/Aadhaar card/), new File(["x"], "card.pdf", { type: "application/pdf" }));
  await userEvent.click(screen.getByRole("button", { name: "Send my details" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Choose at least one working day.");
  await userEvent.click(screen.getByRole("checkbox", { name: "Monday" }));
  await userEvent.click(screen.getByRole("checkbox", { name: /I agree/ }));
  await userEvent.click(screen.getByRole("button", { name: "Send my details" }));
  expect(await screen.findByText(/has received your details/)).toBeInTheDocument();
  const body = fetchApi.mock.calls.at(-1)![1]!.body as FormData;
  expect(JSON.parse(String(body.get("workingHours")))).toEqual([{ day: 1, from: "10:00", to: "18:00" }]);
  expect(body.get("fullName")).toBe("Asha Rao");
  expect((body.get("aadhaarCard") as File).name).toBe("card.pdf");
});
