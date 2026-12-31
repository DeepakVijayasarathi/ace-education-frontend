import { beforeEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AccountDialog } from "@/components/AccountDialog";
import { SessionProvider } from "@/state/session";

beforeEach(() => {
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.hasPointerCapture = vi.fn(() => false);
});

it("applies and remembers the chosen text size", async () => {
  render(
    <MemoryRouter>
      <SessionProvider>
        <AccountDialog open onOpenChange={() => {}} initialTab="preferences" />
      </SessionProvider>
    </MemoryRouter>
  );
  fireEvent.keyDown(screen.getByRole("combobox", { name: "Text size" }), { key: "Enter" });
  fireEvent.keyDown(await screen.findByRole("option", { name: "Large" }), { key: "Enter" });

  expect(document.documentElement.dataset.textSize).toBe("large");
  expect(localStorage.getItem("trn.textSize")).toBe("large");
});
