import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import ClassLinkGate from "./ClassLinkGate";
import { classLinkJoin, saveClassLink } from "@/api/classLinks";

vi.mock("@/lib/api", async (original) => ({ ...(await original<typeof import("@/lib/api")>()), apiEnabled: () => true }));
vi.mock("@/api/classLinks", () => ({ classLinkJoin: vi.fn(), saveClassLink: vi.fn() }));

// The checkbox measures itself, which jsdom does not support.
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });

const LINK = "https://meet.google.com/abc-defg-hij";

const show = (canAddLink: boolean) =>
  render(
    <MemoryRouter initialEntries={["/live/s-1"]}>
      <Routes>
        <Route path="/live/:sessionId" element={<ClassLinkGate home="/" canAddLink={canAddLink} />} />
      </Routes>
    </MemoryRouter>
  );

beforeEach(() => vi.clearAllMocks());

it("lets the teacher add a missing link and then opens the class with it", async () => {
  vi.mocked(classLinkJoin)
    .mockResolvedValueOnce({ sessionId: "s-1", url: null, isHost: true })
    .mockResolvedValue({ sessionId: "s-1", url: LINK, isHost: true });
  vi.mocked(saveClassLink).mockResolvedValue({ link: LINK, classCount: 1 });
  show(true);

  await userEvent.type(await screen.findByLabelText("Zoom, Google Meet or other link"), LINK);
  await userEvent.click(screen.getByRole("button", { name: "Save link and open class" }));

  expect(saveClassLink).toHaveBeenCalledWith("s-1", LINK, false);
  expect(await screen.findByRole("link", { name: "Open class" })).toHaveAttribute("href", LINK);
  expect(screen.getByRole("button", { name: "End class" })).toBeInTheDocument();
});

it("asks a student to wait, without offering to add a link", async () => {
  vi.mocked(classLinkJoin).mockResolvedValue({ sessionId: "s-1", url: null, isHost: false });
  show(false);

  expect(await screen.findByText(/has not added the class link yet/)).toBeInTheDocument();
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Check again" }));
  await waitFor(() => expect(classLinkJoin).toHaveBeenCalledTimes(2));
});
