import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import DeleteAccountRequest from "./DeleteAccountRequest";
import { requestDeletionFromWeb } from "@/api/accountDeletion";

vi.mock("@/api/accountDeletion", () => ({ requestDeletionFromWeb: vi.fn(() => Promise.resolve()) }));
vi.mock("@/features/marketing/site", () => ({
  HEADING: "",
  Mark: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  SiteLayout: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe("public account deletion page", () => {
  it("sends the request and does not say whether an account exists", async () => {
    render(
      <MemoryRouter>
        <DeleteAccountRequest />
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText("Email or mobile number of the account"), { target: { value: " a@b.com " } });
    fireEvent.click(screen.getByRole("button", { name: "Send request" }));

    expect((await screen.findByRole("status")).textContent).toContain("If there is an account");
    expect(requestDeletionFromWeb).toHaveBeenCalledWith("a@b.com", undefined);
  });
});
