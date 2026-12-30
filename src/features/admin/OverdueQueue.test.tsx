import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { apiFetch } from "@/lib/api";
import OverdueQueue from "./OverdueQueue";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
  apiFetch: vi.fn(),
}));

const fetchApi = vi.mocked(apiFetch<unknown>);
const show = () =>
  render(
    <MemoryRouter>
      <OverdueQueue />
    </MemoryRouter>
  );

describe("OverdueQueue", () => {
  beforeEach(() => fetchApi.mockReset());

  it("switches between the queue and the promises", async () => {
    fetchApi.mockResolvedValue({
      outstandingInr: 8000,
      recoveredInr: 0,
      promises: [],
      invoices: [
        { invoiceId: "i", invoiceNumber: "INV-1", parentName: "Meera Shah", parentPhone: null, childName: "Kabir", currency: "INR", outstanding: 8000, dueDate: "2026-12-10", daysOverdue: 3, promise: null },
      ],
    });
    show();
    expect(await screen.findByText("Meera Shah · Kabir")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Record promise" }));
    expect(screen.getByLabelText("Promised amount")).toHaveValue(8000);
    fireEvent.mouseDown(screen.getByRole("tab", { name: "All promises" }));
    expect(screen.getByText("No promises recorded yet")).toBeInTheDocument();
  });

  it("shows an error with a retry instead of an empty queue", async () => {
    fetchApi.mockRejectedValueOnce(new Error("down"));
    show();
    fetchApi.mockResolvedValue({ outstandingInr: 0, recoveredInr: 0, promises: [], invoices: [] });
    fireEvent.click(await screen.findByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Nothing overdue")).toBeInTheDocument();
  });
});
