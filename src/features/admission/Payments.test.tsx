import { beforeEach, describe, expect, it, vi } from "vitest";
import { configure, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { createPaymentLink, listInvoiceRows } from "@/api/billing";
import { TooltipProvider } from "@/components/ui/tooltip";
import AdmissionPayments from "./Payments";

// The first render is slow on a busy machine; that is not what these tests check.
vi.setConfig({ testTimeout: 30_000 });
configure({ asyncUtilTimeout: 5_000 });

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
}));
vi.mock("@/api/billing");
vi.mock("@/components/CashConfirmationsPanel", () => ({ CashConfirmationsPanel: () => null }));
vi.mock("@/state/session", () => ({ useSession: () => ({ hasPermission: () => true }) }));
const toast = vi.fn();
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }) }));

const row = {
  id: "INV-1", apiId: "i1", childName: "Asha", parentName: "Rhea", courseName: "Phonics", department: "D",
  amount: 100, amountPaid: 0, status: "pending", issuedOn: "2026-12-01", dueOn: "2026-12-10",
};

function setClipboard(value: unknown) {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value });
}

async function makeLink() {
  render(
    <MemoryRouter>
      <TooltipProvider>
        <AdmissionPayments />
      </TooltipProvider>
    </MemoryRouter>
  );
  fireEvent.click((await screen.findAllByRole("button", { name: "Payment link" }))[0]);
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listInvoiceRows).mockResolvedValue({ rows: [row], totalCount: 1 } as never);
  vi.mocked(createPaymentLink).mockResolvedValue({ url: "https://pay.example/abc" } as never);
});

describe("payment link copy", () => {
  it.each([
    ["refused", { writeText: () => Promise.reject(new Error("denied")) }],
    ["unavailable", undefined],
  ])("shows the link to copy by hand when the clipboard is %s", async (_name, clipboard) => {
    setClipboard(clipboard);
    await makeLink();
    expect(await screen.findByLabelText(/Copy it from here/)).toHaveValue("https://pay.example/abc");
    expect(toast).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ title: "Link created, but not copied" }));
    expect(screen.queryByText("Link copied")).toBeNull();
  });

  it("says copied only once it really was", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard({ writeText });
    await makeLink();
    expect((await screen.findAllByText("Link copied")).length).toBeGreaterThan(0);
    expect(writeText).toHaveBeenCalledWith("https://pay.example/abc");
    expect(screen.queryByLabelText(/Copy it from here/)).toBeNull();
  });
});
