import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { revealPin } from "@/api/users";
import { UserPinCell } from "./UserPinCell";

vi.mock("@/api/users", () => ({ revealPin: vi.fn(), resetPin: vi.fn() }));

function setClipboard(writeText?: () => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: writeText && { writeText } });
}

beforeEach(() => {
  vi.mocked(revealPin).mockReset().mockResolvedValue("4821");
});
afterEach(() => setClipboard());

describe("Show PIN", () => {
  it("is offered to an Admin only", () => {
    const { rerender } = render(<UserPinCell userId="u" userName="Asha" viewable />);
    expect(screen.queryByRole("button", { name: "Show PIN for Asha" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reset PIN for Asha" })).toBeInTheDocument();

    rerender(<UserPinCell userId="u" userName="Asha" viewable canShowPin />);
    expect(screen.getByRole("button", { name: "Show PIN for Asha" })).toBeEnabled();
  });
});

describe("copying the PIN", () => {
  // userEvent.setup() installs its own clipboard stub, so each case sets the one it wants after it.
  async function copyWith(writeText?: () => Promise<void>) {
    const user = userEvent.setup();
    setClipboard(writeText);
    const { container } = render(<UserPinCell userId="u" userName="Asha" viewable canShowPin />);
    await user.click(screen.getByRole("button", { name: "Show PIN for Asha" }));
    await user.click(await screen.findByRole("button", { name: "Copy PIN" }));
    return container;
  }

  it("shows the tick only once the PIN is really on the clipboard", async () => {
    const container = await copyWith(() => Promise.resolve());
    await waitFor(() => expect(container.querySelector(".lucide-check")).toBeInTheDocument());
  });

  it.each([
    ["refused", () => Promise.reject(new Error("denied"))],
    ["unavailable", undefined],
  ])("shows no tick when the clipboard is %s", async (_label, writeText) => {
    const container = await copyWith(writeText);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(container.querySelector(".lucide-check")).not.toBeInTheDocument();
    expect(container.querySelector(".lucide-copy")).toBeInTheDocument();
  });
});
