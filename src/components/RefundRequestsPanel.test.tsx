import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, configure, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { ApiError, apiFetch } from "@/lib/api";
import { RefundRequestsPanel } from "./RefundRequestsPanel";

// The first render is slow on a busy machine; that is not what these tests check.
vi.setConfig({ testTimeout: 30_000 });
configure({ asyncUtilTimeout: 5_000 });

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
  apiFetch: vi.fn(),
}));
vi.mock("@/state/session", () => ({ useSession: () => ({ hasPermission: () => true }) }));

const fetchApi = vi.mocked(apiFetch<unknown>);
const refund = { id: "r1", paymentTransactionId: "t1", invoiceNumber: "INV-1", amount: 500, currency: "USD", reason: "Moved away", status: "Requested" };
let refunds: unknown[];
let review: () => Promise<unknown>;

const sent = () => fetchApi.mock.calls.filter(([path]) => path === "/api/invoices/refunds/r1/review").map(([, init]) => JSON.parse(String(init?.body)));

beforeEach(() => {
  vi.resetAllMocks();
  refunds = [refund];
  review = async () => refund;
  fetchApi.mockImplementation((path) => (path === "/api/invoices/refunds" ? Promise.resolve(refunds) : review()));
});

async function openDialog(action: string) {
  render(<RefundRequestsPanel />);
  fireEvent.click(await screen.findByRole("button", { name: action }));
  return screen.findByRole("dialog");
}

describe("RefundRequestsPanel", () => {
  it("shows a failed load as an error with Retry", async () => {
    fetchApi.mockRejectedValueOnce(new Error("Server is down"));
    render(<RefundRequestsPanel />);
    expect(await screen.findByText("Couldn't load refund requests")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Moved away")).toBeInTheDocument();
  });

  it("approves and rejects with the unchanged bodies", async () => {
    const dialog = await openDialog("Approve & refund");
    expect(dialog).toHaveTextContent(/paid in cash, no money is sent/);
    expect(document.body).toHaveTextContent("$500 — INV-1");
    expect(dialog).toHaveTextContent("$500 is sent back");
    fireEvent.click(within(dialog).getByRole("button", { name: "Approve & refund" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(screen.getByRole("button", { name: "Reject" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));
    await waitFor(() => expect(sent()).toEqual([{ approve: true }, { approve: false }]));
  });

  it("records a manual refund once, with its trimmed reference", async () => {
    const dialog = await openDialog("Refunded manually");
    expect(dialog).toHaveTextContent("No money will be sent by the system");
    expect(dialog).toHaveTextContent("already returned $500");
    const record = within(dialog).getByRole("button", { name: "Record refund" });
    const reference = within(dialog).getByLabelText(/Payment reference/);
    expect(reference).toHaveAttribute("maxlength", "200");
    fireEvent.change(reference, { target: { value: "   " } });
    expect(record).toBeDisabled();
    fireEvent.change(reference, { target: { value: " UTR123 " } });

    let finish!: (v: unknown) => void;
    review = () => new Promise((resolve) => (finish = resolve));
    act(() => {
      record.click();
      record.click();
    });
    expect(record).toBeDisabled();
    await act(async () => finish(refund));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(sent()).toEqual([{ approve: true, refundedManually: true, manualReference: "UTR123" }]);
  });

  it("keeps the dialog open with the server's explanation when a refund is refused", async () => {
    review = () => Promise.reject(new ApiError(400, "Payment links can't be refunded here. Refund it yourself."));
    const dialog = await openDialog("Approve & refund");
    fireEvent.click(within(dialog).getByRole("button", { name: "Approve & refund" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Refund it yourself");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("lists an approved but unfinished refund as stuck, with only the manual option", async () => {
    refunds = [{ ...refund, status: "Approved" }, { ...refund, id: "r2", reason: "Done", status: "Processed" }];
    render(<RefundRequestsPanel />);
    expect(await screen.findByText("Stuck, needs checking")).toBeInTheDocument();
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual(["Refunded manually"]);
    expect(screen.queryByText("Done")).toBeNull();
  });
});
