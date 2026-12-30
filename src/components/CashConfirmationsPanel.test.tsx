import { beforeEach, describe, expect, it, vi } from "vitest";
import { configure, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { confirmCashIntent, listCashIntents } from "@/api/billing";
import { CashConfirmationsPanel } from "./CashConfirmationsPanel";

// The first render is slow on a busy machine; that is not what these tests check.
vi.setConfig({ testTimeout: 30_000 });
configure({ asyncUtilTimeout: 5_000 });

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
}));
vi.mock("@/api/billing");
vi.mock("@/state/session", () => ({ useSession: () => ({ hasPermission: () => true }) }));

const list = vi.mocked(listCashIntents);
const confirm = vi.mocked(confirmCashIntent);
const intent = {
  transactionId: "t1", invoiceId: "i1", invoiceNumber: "INV-1", parentName: "Rhea", amount: 120, currency: "USD",
  reference: "CASH-1", requestedAtUtc: "2026-12-01T00:00:00Z",
};

async function openDialog() {
  render(<CashConfirmationsPanel />);
  fireEvent.click(await screen.findByRole("button", { name: "Confirm collected" }));
  return screen.findByRole("dialog");
}

beforeEach(() => {
  vi.resetAllMocks();
  list.mockResolvedValue([intent]);
  confirm.mockResolvedValue(intent);
});

describe("CashConfirmationsPanel", () => {
  it("shows a failed load as an error with Retry, not as an empty queue", async () => {
    list.mockRejectedValueOnce(new Error("Server is down"));
    render(<CashConfirmationsPanel />);
    expect(await screen.findByText("Couldn't load cash confirmations")).toBeInTheDocument();
    expect(screen.queryByText(/Every parent/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Rhea")).toBeInTheDocument();
  });

  it("uses the invoice's currency everywhere, and labels the amount box", async () => {
    render(<CashConfirmationsPanel />);
    fireEvent.change(await screen.findByLabelText(/Amount collected \(USD\).*INV-1/), { target: { value: "50" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm collected" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Marks $50 as received");
    expect(document.body.textContent).not.toContain("₹");
    fireEvent.click(within(dialog).getByRole("button", { name: "Confirm collected" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(confirm).toHaveBeenCalledWith("t1", 50);
  });

  it("keeps the dialog and its error up when a confirm fails, even if the queue empties", async () => {
    confirm.mockRejectedValue(new Error("Already paid. Do not collect the cash."));
    const dialog = await openDialog();
    list.mockResolvedValue([]);
    fireEvent.click(within(dialog).getByRole("button", { name: "Confirm collected" }));
    await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
    expect(await screen.findByText("No pending cash confirmations")).toBeInTheDocument();
    expect(within(screen.getByRole("dialog")).getByRole("alert")).toHaveTextContent("Do not collect the cash");
  });
});
