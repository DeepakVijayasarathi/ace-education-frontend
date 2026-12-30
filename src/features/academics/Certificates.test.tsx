import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ApiError, apiFetch } from "@/lib/api";
import Certificates from "./Certificates";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
  apiFetch: vi.fn(),
}));

// Radix Select needs layout APIs jsdom lacks; a native select keeps the form behaviour.
vi.mock("@/components/ui/select", () => ({
  Select: ({ value, onValueChange, children }: { value: string; onValueChange: (v: string) => void; children: React.ReactNode }) => (
    <select value={value} onChange={(e) => onValueChange(e.target.value)}>
      <option value="" />
      {children}
    </select>
  ),
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: React.ReactNode }) => <option value={value}>{children}</option>,
}));

const fetchApi = vi.mocked(apiFetch<unknown>);

describe("Issue certificate", () => {
  beforeEach(() => fetchApi.mockReset());

  function mockApi(issue: () => Promise<unknown>) {
    fetchApi.mockImplementation((path, init) => {
      if (init?.method === "POST") return issue();
      if (/students/.test(path)) return Promise.resolve([{ childId: "c-1", name: "Asha Rao" }]);
      if (/batches/.test(path)) return Promise.resolve([{ id: "b-1", name: "Phonics A1", courseName: "Phonics" }]);
      return Promise.resolve([]);
    });
  }

  async function openAndPickStudent() {
    render(<Certificates canIssue />);
    fireEvent.click(screen.getByRole("button", { name: /Issue certificate/ }));
    const student = await screen.findByRole("option", { name: "Asha Rao" });
    fireEvent.change(student.closest("select")!, { target: { value: "c-1" } });
    return screen.getByRole("button", { name: "Issue" });
  }

  it("issues one certificate on a double click", async () => {
    let finish = () => {};
    const post = vi.fn(() => new Promise((resolve) => (finish = () => resolve(undefined))));
    mockApi(post);
    const issue = await openAndPickStudent();
    fireEvent.click(issue);
    fireEvent.click(issue);
    fireEvent.submit(issue.closest("form")!);
    expect(issue).toBeDisabled();
    expect(post).toHaveBeenCalledTimes(1);

    await act(async () => finish());
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("shows the server's message in the form when the certificate already exists", async () => {
    mockApi(() => Promise.reject(new ApiError(409, "Asha Rao already has this certificate.")));
    const issue = await openAndPickStudent();
    fireEvent.click(issue);
    expect(await screen.findByText("Asha Rao already has this certificate.")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(issue).toBeEnabled();
  });
});
