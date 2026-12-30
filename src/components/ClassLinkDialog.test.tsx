import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ClassLinkDialog } from "./ClassLinkDialog";
import { saveClassLink } from "@/api/classLinks";
import { Toaster } from "@/components/ui/toaster";
import type { ClassSession } from "@/types";

vi.mock("@/api/classLinks", () => ({ saveClassLink: vi.fn() }));

// jsdom has no ResizeObserver; the checkbox uses one.
vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });

const session: ClassSession = {
  id: "s1", title: "Phonics", batchId: "b1", teacherId: "t1", teacherName: "T", childIds: [],
  date: "2027-01-04", startTime: "17:00", duration: 30, status: "scheduled", type: "group",
};
const LINK = "https://zoom.us/j/1";

describe("ClassLinkDialog", () => {
  beforeEach(() => {
    vi.mocked(saveClassLink).mockReset().mockResolvedValue({ link: LINK, classCount: 13 });
  });

  it("repeats a batch's link for 30 days unless unticked", async () => {
    const onSaved = vi.fn();
    render(<ClassLinkDialog session={session} onClose={() => {}} onSaved={onSaved} />);
    fireEvent.change(screen.getByLabelText(/Zoom, Google Meet/), { target: { value: ` ${LINK} ` } });
    fireEvent.click(screen.getByRole("button", { name: "Save link" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(saveClassLink).toHaveBeenCalledWith("s1", LINK, true);
  });

  it("can change or remove the link of one class only", async () => {
    render(<ClassLinkDialog session={{ ...session, meetingLink: LINK }} onClose={() => {}} onSaved={() => {}} />);
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Remove link" }));
    await waitFor(() => expect(saveClassLink).toHaveBeenCalledWith("s1", "", false));
  });

  it.each([
    [true, /sent to the parent on WhatsApp/],
    [false, /not sent on WhatsApp/],
  ])("says whether a demo's parent got the link (%s)", async (sentToParent, message) => {
    vi.mocked(saveClassLink).mockResolvedValue({ link: LINK, classCount: 1, sentToParent });
    render(<><ClassLinkDialog session={{ ...session, batchId: undefined }} onClose={() => {}} onSaved={() => {}} /><Toaster /></>);
    fireEvent.change(screen.getByLabelText(/Zoom, Google Meet/), { target: { value: LINK } });
    fireEvent.click(screen.getByRole("button", { name: "Save link" }));
    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  it("offers no repeat for a demo, and shows why a link was refused", async () => {
    vi.mocked(saveClassLink).mockRejectedValue(new Error("no"));
    render(<ClassLinkDialog session={{ ...session, batchId: undefined }} onClose={() => {}} onSaved={() => {}} />);
    expect(screen.queryByRole("checkbox")).toBeNull();
    fireEvent.change(screen.getByLabelText(/Zoom, Google Meet/), { target: { value: "hello" } });
    fireEvent.click(screen.getByRole("button", { name: "Save link" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(saveClassLink).toHaveBeenCalledWith("s1", "hello", false);
  });
});
