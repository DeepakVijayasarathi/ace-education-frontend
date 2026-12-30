import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { getBulkEmailRecipientCount, sendBulkEmail } from "@/api/reports";
import { ApiError } from "@/lib/api";
import SubAdminBulkEmail from "./BulkEmail";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
}));
vi.mock("@/state/session", () => ({ useSession: () => ({ hasPermission: () => true }) }));
vi.mock("@/api/batches", () => ({ listBatches: vi.fn().mockResolvedValue([]) }));
vi.mock("@/api/reports", () => ({
  getBulkEmailRecipientCount: vi.fn(),
  sendBulkEmail: vi.fn(),
  waitForBulkEmailDelivery: vi.fn().mockResolvedValue({ success: 3, failed: 0 }),
  getBulkEmailHistory: vi.fn().mockResolvedValue([]),
  getEmailHistory: vi.fn().mockResolvedValue([]),
}));

beforeEach(() => {
  vi.mocked(getBulkEmailRecipientCount).mockReset().mockResolvedValue(9);
  vi.mocked(sendBulkEmail).mockReset().mockResolvedValue({ recipientCount: 3 } as never);
});

async function compose(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/Subject/), "Holiday");
  await user.type(screen.getByLabelText(/Message/), "Closed on Friday");
}

it("offers Retry when the recipient count fails, and keeps Send locked until it is known", async () => {
  vi.mocked(getBulkEmailRecipientCount).mockRejectedValueOnce(new ApiError(500, "Server is down."));
  const user = userEvent.setup();
  render(<SubAdminBulkEmail />);
  expect(await screen.findByText(/count the recipients/)).toBeInTheDocument();
  await compose(user);
  expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();

  await user.click(screen.getByRole("button", { name: "Retry" }));
  expect(await screen.findByText(/This will be delivered to/)).toHaveTextContent("9 recipients");
  expect(screen.getByRole("button", { name: "Send" })).toBeEnabled();
});

it("goes back to the live count after Compose Another", async () => {
  const user = userEvent.setup();
  render(<SubAdminBulkEmail />);
  await compose(user);
  await user.click(await screen.findByRole("button", { name: "Send" }));
  await user.click(await screen.findByRole("button", { name: "Send" }));
  expect(await screen.findByText(/was delivered to 3 recipients/)).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: "Compose Another" }));
  expect(await screen.findByText(/This will be delivered to/)).toHaveTextContent("9 recipients");
});
