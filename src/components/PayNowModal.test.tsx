import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, configure, fireEvent, render, screen, waitFor } from "@testing-library/react";
import * as portal from "@/api/parentPortal";
import { PayNowModal } from "./PayNowModal";

// The first render is slow on a busy machine; that is not what these tests check.
vi.setConfig({ testTimeout: 30_000 });
configure({ asyncUtilTimeout: 5_000 });

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
}));
vi.mock("@/lib/policies", () => ({ usePolicies: () => ({ termsUrl: null, termsText: null, cancelCutoffMinutes: 60 }) }));
vi.mock("@/api/parentPortal");

const api = vi.mocked(portal);
const URL_ = "https://checkout.example/x";
const proof = { razorpay_order_id: "o1", razorpay_payment_id: "pay_1", razorpay_signature: "sig" };
const unpaid = { status: "Pending", amount: 120, amountPaid: 0 } as never;
const paid = { status: "Paid", amount: 120, amountPaid: 120 } as never;

interface Checkout {
  handler: (r: typeof proof) => void;
  modal: { ondismiss: () => void };
}
let checkout: Checkout;
let events: Record<string, (r: { error?: { description?: string } }) => void>;
let opened: number;

function fakeTab() {
  return { opener: window as unknown, closed: false, close: vi.fn(), location: { replace: vi.fn() }, document: { title: "", body: { textContent: "" } } };
}

const props = { open: true, onOpenChange: vi.fn(), amount: 120, invoiceId: "inv-1", currency: "USD" };
const payButton = () => screen.queryByRole("button", { name: /^(Pay \$|Processing)/ });

async function show(method: string, termsRequired = false) {
  api.getTermsStatus.mockResolvedValue({ required: termsRequired });
  api.getPaymentMethods.mockResolvedValue([{ key: method, name: "Gateway" }]);
  const view = render(<PayNowModal {...props} />);
  await screen.findByRole("button", { name: "Gateway" });
  if (!termsRequired) await waitFor(() => expect(payButton()).toBeEnabled());
  return view;
}

const realOpen = window.open;
beforeEach(() => {
  vi.resetAllMocks();
  sessionStorage.clear();
  opened = 0;
  events = {};
  api.startInlineCheckout.mockResolvedValue({ mode: "inline", keyId: "k", orderId: "o1", amount: 12000, currency: "USD" } as never);
  window.Razorpay = class {
    constructor(options: Record<string, unknown>) {
      checkout = options as unknown as Checkout;
    }
    on(name: string, cb: (typeof events)[string]) {
      events[name] = cb;
    }
    open() {
      opened++;
    }
  } as never;
});
afterEach(() => {
  window.open = realOpen;
  delete (window as { AceApp?: unknown }).AceApp;
  vi.restoreAllMocks();
});

describe("redirect checkout", () => {
  it("opens the tab inside the click, before any request, then sends it to the gateway", async () => {
    const tab = fakeTab();
    window.open = vi.fn(() => tab as never);
    api.acceptTerms.mockResolvedValue();
    api.payInvoice.mockResolvedValue({ mode: "redirect", url: URL_, message: "Finish there" } as never);
    await show("cashfree", true);
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(payButton()!);

    expect(window.open).toHaveBeenCalledTimes(1);
    expect(vi.mocked(window.open).mock.calls[0]).toEqual(["", "_blank"]);
    expect(tab.opener).toBeNull();
    expect(api.payInvoice).not.toHaveBeenCalled();

    expect(await screen.findByText("Finish there")).toBeInTheDocument();
    expect(tab.location.replace).toHaveBeenCalledWith(URL_);
    expect(tab.close).not.toHaveBeenCalled();
    expect(screen.queryByText(/blocked/)).toBeNull();
    expect(payButton()).toBeNull();
  });

  it("says blocked only when no tab opened, with a link and no second Pay button", async () => {
    window.open = vi.fn(() => null);
    api.payInvoice.mockResolvedValue({ mode: "redirect", url: URL_, message: null } as never);
    await show("cashfree");
    fireEvent.click(payButton()!);
    expect(await screen.findByText(/browser blocked/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Open payment page/ })).toHaveAttribute("href", URL_);
    expect(payButton()).toBeNull();
  });

  it("closes the blank tab when the checkout can't start", async () => {
    const outcomes = [
      () => api.payInvoice.mockRejectedValueOnce(new Error("Gateway down")),
      () => api.payInvoice.mockResolvedValueOnce({ mode: "unavailable", message: "Turned off" } as never),
      () => api.payInvoice.mockResolvedValueOnce({ mode: "redirect", url: "javascript:alert(1)" } as never),
      () => api.payInvoice.mockResolvedValueOnce({ mode: "cash", message: "Noted" } as never),
    ];
    for (const outcome of outcomes) {
      const tab = fakeTab();
      window.open = vi.fn(() => tab as never);
      outcome();
      const view = await show("cashfree");
      fireEvent.click(payButton()!);
      await waitFor(() => expect(tab.close).toHaveBeenCalledTimes(1));
      expect(tab.location.replace).not.toHaveBeenCalled();
      view.unmount();
    }
  });

  it("closes the blank tab when the terms can't be recorded", async () => {
    const tab = fakeTab();
    window.open = vi.fn(() => tab as never);
    api.acceptTerms.mockRejectedValue(new Error("Try later"));
    await show("cashfree", true);
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(payButton()!);
    expect(await screen.findByRole("alert")).toHaveTextContent("Try later");
    expect(tab.close).toHaveBeenCalled();
    expect(api.payInvoice).not.toHaveBeenCalled();
    expect(payButton()).toBeEnabled();
  });

  it("opens no tab for cash", async () => {
    window.open = vi.fn();
    api.payInvoice.mockResolvedValue({ mode: "cash", message: "Pay at the centre" } as never);
    await show("cash");
    fireEvent.click(payButton()!);
    expect(await screen.findByText("Cash payment noted")).toBeInTheDocument();
    expect(window.open).not.toHaveBeenCalled();
  });

  it("hands the link to the mobile app and keeps it on screen, without claiming a block", async () => {
    (window as { AceApp?: unknown }).AceApp = { postMessage: vi.fn() };
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("AceApp AceAppPayments");
    window.open = vi.fn(() => null);
    api.payInvoice.mockResolvedValue({ mode: "redirect", url: URL_, message: null } as never);
    await show("cashfree");
    fireEvent.click(payButton()!);
    expect(await screen.findByRole("link", { name: /Open payment page/ })).toHaveAttribute("href", URL_);
    expect(vi.mocked(window.open).mock.calls).toEqual([[URL_, "_blank"]]);
    expect(screen.queryByText(/blocked/)).toBeNull();
  });
});

describe("double click", () => {
  it("starts one checkout, even while the terms are still being saved", async () => {
    window.open = vi.fn(() => fakeTab() as never);
    let accept!: () => void;
    api.acceptTerms.mockReturnValue(new Promise<void>((resolve) => (accept = resolve)));
    api.payInvoice.mockResolvedValue({ mode: "redirect", url: URL_, message: "Finish there" } as never);
    await show("cashfree", true);
    fireEvent.click(screen.getByRole("checkbox"));
    const button = payButton()!;
    // One act(): both clicks land before React can re-render the button as disabled.
    act(() => {
      button.click();
      button.click();
    });
    expect(payButton()).toBeDisabled();
    await act(async () => accept());
    await screen.findByText("Finish there");
    expect(api.acceptTerms).toHaveBeenCalledTimes(1);
    expect(api.payInvoice).toHaveBeenCalledTimes(1);
    expect(window.open).toHaveBeenCalledTimes(1);
  });
});

describe("Razorpay", () => {
  async function openCheckout() {
    const view = await show("razorpay");
    fireEvent.click(payButton()!);
    await screen.findByText("Complete your payment");
    expect(opened).toBe(1);
    return view;
  }

  it("never offers Pay again after a charge whose verification failed", async () => {
    api.verifyInlineCheckout.mockRejectedValue(new Error("x"));
    api.refreshInvoicePayment.mockResolvedValue(unpaid);
    const view = await openCheckout();
    await act(async () => checkout.handler(proof));

    expect(await screen.findByText("Payment received, confirming")).toBeInTheDocument();
    expect(screen.getByText("pay_1")).toBeInTheDocument();
    expect(payButton()).toBeNull();

    // Closing and opening again (or reloading the page) must not bring the button back.
    view.unmount();
    render(<PayNowModal {...props} />);
    expect(await screen.findByText("Payment received, confirming")).toBeInTheDocument();
    expect(payButton()).toBeNull();

    await waitFor(() => expect(screen.getByRole("button", { name: "Check again" })).toBeEnabled());
    api.verifyInlineCheckout.mockResolvedValue(paid);
    fireEvent.click(screen.getByRole("button", { name: "Check again" }));
    expect(await screen.findByText("Payment successful")).toBeInTheDocument();
    expect(api.verifyInlineCheckout).toHaveBeenLastCalledWith("inv-1", { orderId: "o1", paymentId: "pay_1", signature: "sig" });
    expect(sessionStorage.length).toBe(0);
    expect(api.startInlineCheckout).toHaveBeenCalledTimes(1);
  });

  it("accepts the gateway's own answer when only the proof check failed", async () => {
    api.verifyInlineCheckout.mockRejectedValue(new Error("x"));
    api.refreshInvoicePayment.mockResolvedValue(paid);
    await openCheckout();
    await act(async () => checkout.handler(proof));
    expect(await screen.findByText("Payment successful")).toBeInTheDocument();
  });

  it("stays on the inline step after a failed attempt until the Razorpay window closes", async () => {
    await openCheckout();
    act(() => events["payment.failed"]({ error: { description: "Bank declined" } }));
    expect(screen.getByText(/Bank declined/)).toBeInTheDocument();
    expect(payButton()).toBeNull();
    act(() => checkout.modal.ondismiss());
    expect(payButton()).toBeEnabled();
    expect(screen.getByRole("alert")).toHaveTextContent("Bank declined");
  });
});
