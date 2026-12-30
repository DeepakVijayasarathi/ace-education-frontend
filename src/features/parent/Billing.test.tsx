import { expect, it, vi } from "vitest";
import { configure, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import * as portal from "@/api/parentPortal";
import { TooltipProvider } from "@/components/ui/tooltip";
import ParentBilling from "./Billing";

// The first render is slow on a busy machine; that is not what these tests check.
vi.setConfig({ testTimeout: 30_000 });
configure({ asyncUtilTimeout: 5_000 });

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
}));
vi.mock("@/api/parentPortal");
vi.mock("@/state/session", () => ({ useSession: () => ({ children: [] }) }));

const invoice = (n: number, amount: number, amountPaid: number, currency: string, status: string) => ({
  id: `i${n}`, invoiceNumber: `INV-${n}`, parentProfileId: "p", childName: "Asha", courseName: "Phonics", departmentName: "D",
  amount, amountPaid, currency, status, issuedAtUtc: "2025-03-01T00:00:00Z", dueDate: "2025-03-10", inrRate: currency === "USD" ? 80 : 1,
});

it("totals what was paid per currency, part payments included, and labels the issue date truthfully", async () => {
  vi.mocked(portal.getParentDashboard).mockResolvedValue({ children: [] } as never);
  vi.mocked(portal.getParentInvoices).mockResolvedValue([
    invoice(1, 1000, 1000, "INR", "Paid"),
    invoice(2, 900, 300, "INR", "PartiallyPaid"),
    invoice(3, 120, 120, "USD", "Paid"),
  ] as never);
  render(
    <MemoryRouter>
      <TooltipProvider>
        <ParentBilling />
      </TooltipProvider>
    </MemoryRouter>
  );
  expect(await screen.findByText("₹1,300 + $120")).toBeInTheDocument();
  expect(screen.getByText("Total paid")).toBeInTheDocument();
  expect(screen.getAllByText(/Issued on 1 March 2025/)).toHaveLength(2);
  expect(screen.queryByText(/Paid on/)).toBeNull();
});
