import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, configure, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import * as portal from "@/api/parentPortal";
import { AccountSuspendedScreen } from "./AccountSuspendedScreen";

// The first render is slow on a busy machine; that is not what these tests check.
vi.setConfig({ testTimeout: 30_000 });
configure({ asyncUtilTimeout: 5_000 });

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
}));
vi.mock("@/lib/policies", () => ({ usePolicies: () => ({ termsUrl: null, termsText: null, cancelCutoffMinutes: 60 }) }));
vi.mock("@/api/parentPortal");
const logout = vi.fn();
vi.mock("@/state/session", () => ({ useSession: () => ({ logout }) }));

const api = vi.mocked(portal);
const invoice = {
  id: "inv-1", invoiceNumber: "INV-1", parentProfileId: "p", childId: "c1", childName: "Asha", departmentName: "D",
  amount: 120, amountPaid: 0, currency: "USD", status: "Overdue", issuedAtUtc: "2026-12-01T00:00:00Z", dueDate: "2026-12-10",
};
const dashboard = { children: [{ childId: "c1", name: "Asha", isSuspended: true, suspendedInvoiceId: "inv-1" }] };
const onRecheck = vi.fn();

const show = () =>
  render(
    <MemoryRouter initialEntries={["/parent"]}>
      <Routes>
        <Route path="/parent" element={<AccountSuspendedScreen onRecheck={onRecheck} />} />
        <Route path="/login" element={<p>Sign in page</p>} />
      </Routes>
    </MemoryRouter>
  );

beforeEach(() => {
  vi.resetAllMocks();
  sessionStorage.clear();
  api.getParentDashboard.mockResolvedValue(dashboard as never);
  api.getParentInvoices.mockResolvedValue([invoice] as never);
  api.getTermsStatus.mockResolvedValue({ required: false });
  api.getPaymentMethods.mockResolvedValue([{ key: "razorpay", name: "Razorpay" }]);
  api.refreshInvoicePayment.mockResolvedValue(invoice as never);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete (window as { AceApp?: unknown }).AceApp;
});

describe("AccountSuspendedScreen", () => {
  it("shows the invoice's own currency on the card and in the payment pop-up", async () => {
    show();
    expect(await screen.findByText("$120")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Pay Now" }));
    expect(await screen.findByRole("button", { name: "Pay $120" })).toBeInTheDocument();
    expect(screen.queryByText(/₹/)).toBeNull();
  });

  it("shows a failed load as a failure, and Retry recovers", async () => {
    api.getParentInvoices.mockRejectedValueOnce(new Error("Server is down"));
    show();
    expect(await screen.findByText("Couldn't load your invoice")).toBeInTheDocument();
    expect(screen.queryByText(/Couldn't find the specific invoice/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("$120")).toBeInTheDocument();
  });

  it("checks by itself, but not while the payment pop-up is open", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    show();
    await screen.findByText("$120");
    await act(() => vi.advanceTimersByTimeAsync(30_000));
    expect(onRecheck).toHaveBeenCalledTimes(1);
    expect(api.getParentInvoices).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole("button", { name: "Pay Now" }));
    await act(() => vi.advanceTimersByTimeAsync(90_000));
    expect(onRecheck).toHaveBeenCalledTimes(1);
  });

  it("checks again on request and says when access is still on hold", async () => {
    show();
    await screen.findByText("$120");
    fireEvent.click(screen.getByRole("button", { name: "Check again" }));
    expect(await screen.findByText(/still on hold/)).toBeInTheDocument();
    expect(api.refreshInvoicePayment).toHaveBeenCalledWith("inv-1");
    expect(onRecheck).toHaveBeenCalledTimes(1);
  });

  it("offers log out and check again in the mobile app too, with no fee shown", async () => {
    (window as { AceApp?: unknown }).AceApp = { postMessage: vi.fn() };
    show();
    await waitFor(() => expect(api.getParentInvoices).toHaveBeenCalled());
    expect(screen.queryByText("$120")).toBeNull();
    expect(screen.getByRole("button", { name: "Check again" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(logout).toHaveBeenCalled();
    expect(await screen.findByText("Sign in page")).toBeInTheDocument();
  });
});
