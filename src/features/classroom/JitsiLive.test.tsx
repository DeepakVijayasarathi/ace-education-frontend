import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import JitsiLive from "./JitsiLive";

vi.mock("@/state/session", () => ({ useSession: () => ({ userName: "Classroom user" }) }));
vi.mock("./jitsiScript", () => ({ loadJitsiScript: vi.fn().mockResolvedValue(undefined) }));
vi.mock("./InteractivePanel", () => ({
  default: ({ onStaffJoining }: { onStaffJoining: StaffJoiningHandler }) => {
    staffJoining = onStaffJoining;
    return null;
  },
}));
vi.mock("./AnnotationOverlay", async () => {
  const { forwardRef } = await import("react");
  return {
    default: forwardRef<unknown, { onLocalOp?: unknown }>(({ onLocalOp }, _ref) => (
      <div data-testid="annotation-overlay" data-relays-marks={Boolean(onLocalOp)} />
    )),
  };
});
vi.mock("@/api/sessions", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/api/sessions")>(),
  getClassroomSettings: vi.fn().mockResolvedValue({ autoRecordEnabled: false }),
}));

const instances: FakeJitsi[] = [];
type StaffJoiningHandler = (name: string, isTeacher: boolean) => void;
let staffJoining: StaffJoiningHandler | undefined;

class FakeJitsi {
  private readonly listeners = new Map<string, (payload: object) => void>();
  executeCommand = vi.fn();
  getContentSharingParticipants = vi.fn().mockResolvedValue({ sharingParticipantIds: [] });
  dispose = vi.fn(() => this.emit("readyToClose"));

  constructor(_domain: string, readonly options: { configOverwrite: Record<string, unknown> }) {
    instances.push(this);
  }

  addListener(event: string, listener: (payload: object) => void) {
    this.listeners.set(event, listener);
  }

  emit(event: string, payload = {}) {
    this.listeners.get(event)?.(payload);
  }
}

function renderClassroom(mode: "teacher" | "student", onLeave = vi.fn(), sessionId?: string, startUnmuted = false, preferStageOnPortraitPhone = false, isPersonalRoom = false) {
  render(
    <MemoryRouter>
      <JitsiLive room="test-room" mode={mode} sessionId={sessionId} joinOverride={{ domain: "video.example.test" }} onLeave={onLeave} startUnmuted={startUnmuted} preferStageOnPortraitPhone={preferStageOnPortraitPhone} isPersonalRoom={isPersonalRoom} />
    </MemoryRouter>
  );
  return onLeave;
}

describe("classroom media controls", () => {
  beforeEach(() => {
    instances.length = 0;
    staffJoining = undefined;
    vi.stubGlobal("JitsiMeetExternalAPI", FakeJitsi);
    vi.stubGlobal("matchMedia", vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })));
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getDisplayMedia: vi.fn() },
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("reconnects the teacher's video without invoking the classroom exit", async () => {
    const onLeave = renderClassroom("teacher");
    await waitFor(() => expect(instances).toHaveLength(1));
    const first = instances[0];
    await act(async () => first.emit("videoConferenceJoined", { id: "teacher" }));
    act(() => first.emit("audioMuteStatusChanged", { muted: true }));
    act(() => first.emit("videoMuteStatusChanged", { muted: true }));

    fireEvent.click(screen.getByRole("button", { name: "Fix audio/video" }));
    await waitFor(() => expect(instances).toHaveLength(2));
    expect(first.dispose).toHaveBeenCalledOnce();
    expect(instances[1].options.configOverwrite).toMatchObject({
      startWithAudioMuted: true,
      startWithVideoMuted: true,
    });
    expect(onLeave).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Fix audio/video" })).toBeDisabled();

    await act(async () => instances[1].emit("videoConferenceJoined", { id: "teacher-new" }));
    expect(screen.getByRole("button", { name: "Fix audio/video" })).toBeEnabled();
    act(() => instances[1].emit("readyToClose"));
    expect(onLeave).toHaveBeenCalledOnce();
  });

  it("leaves the current layout alone on an empty sharing update", async () => {
    renderClassroom("student");
    await waitFor(() => expect(instances).toHaveLength(1));
    const call = instances[0];
    await act(async () => call.emit("videoConferenceJoined", { id: "student" }));
    expect(call.executeCommand).toHaveBeenCalledWith("setTileView", true);

    call.executeCommand.mockClear();
    act(() => call.emit("contentSharingParticipantsChanged", { data: [] }));
    expect(call.executeCommand).not.toHaveBeenCalled();
  });

  it("lets a personal room host retry before joining without showing the live status early", async () => {
    const onLeave = renderClassroom("teacher", vi.fn(), undefined, false, false, true);
    await waitFor(() => expect(instances).toHaveLength(1));
    expect(screen.queryByText(/Your class is live/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Fix audio/video" }));
    await waitFor(() => expect(instances).toHaveLength(2));
    expect(onLeave).not.toHaveBeenCalled();
    await act(async () => instances[1].emit("videoConferenceJoined", { id: "host" }));
    expect(screen.getByText(/Your class is live/)).toBeVisible();
  });

  it.each([
    { portrait: true, guest: true, tileView: false },
    { portrait: false, guest: true, tileView: true },
    { portrait: true, guest: false, tileView: true },
  ])("uses tile view $tileView for portrait phone $portrait and guest link $guest", async ({ portrait, guest, tileView }) => {
    vi.stubGlobal("matchMedia", vi.fn((query: string) => ({
      matches: portrait && query === "(orientation: portrait) and (max-width: 600px) and (pointer: coarse)",
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })));
    renderClassroom("student", vi.fn(), undefined, false, guest);
    await waitFor(() => expect(instances).toHaveLength(1));
    const call = instances[0];
    await act(async () => call.emit("videoConferenceJoined", { id: "student" }));
    expect(call.executeCommand).toHaveBeenCalledWith("setTileView", tileView);

    call.executeCommand.mockClear();
    act(() => call.emit("contentSharingParticipantsChanged", { data: ["teacher"] }));
    expect(call.executeCommand).toHaveBeenLastCalledWith("setTileView", false);
    act(() => call.emit("contentSharingParticipantsChanged", { data: [] }));
    expect(call.executeCommand).toHaveBeenLastCalledWith("setTileView", tileView);
  });

  it("holds a returning teacher's knock until the local moderator can admit it", async () => {
    renderClassroom("student", vi.fn(), "12345678-1234-1234-1234-123456789abc");
    await waitFor(() => expect(instances).toHaveLength(1));
    const call = instances[0];
    await act(async () => call.emit("videoConferenceJoined", { id: "student" }));
    expect(staffJoining).toBeDefined();
    act(() => {
      staffJoining?.("Class teacher", true);
      call.emit("knockingParticipant", { participant: { id: "returning-teacher", name: "Class teacher" } });
      call.emit("knockingParticipant", { participant: { id: "other-guest", name: "Another guest" } });
    });
    expect(call.executeCommand).not.toHaveBeenCalledWith("answerKnockingParticipant", "returning-teacher", true);

    act(() => call.emit("participantRoleChanged", { id: "student", role: "moderator" }));
    expect(call.executeCommand).toHaveBeenCalledWith("answerKnockingParticipant", "returning-teacher", true);
    expect(call.executeCommand).not.toHaveBeenCalledWith("answerKnockingParticipant", "other-guest", true);
  });

  it("prevents viewport-misaligned annotation while screen sharing", async () => {
    renderClassroom("teacher");
    await waitFor(() => expect(instances).toHaveLength(1));
    const call = instances[0];
    await act(async () => call.emit("videoConferenceJoined", { id: "teacher" }));
    const overlay = screen.getByTestId("annotation-overlay");
    expect(overlay).toHaveAttribute("data-relays-marks", "true");

    act(() => call.emit("screenSharingStatusChanged", { on: true }));
    expect(overlay).toHaveAttribute("data-relays-marks", "false");
    expect(screen.getByRole("button", { name: "Mark on screen" })).toBeDisabled();
    expect(screen.getByText(/teacher and child see different-sized video layouts/)).toBeVisible();
    expect(screen.getByRole("button", { name: "Annotated share" })).toBeEnabled();

    act(() => call.emit("screenSharingStatusChanged", { on: false }));
    expect(overlay).toHaveAttribute("data-relays-marks", "true");
    expect(screen.getByRole("button", { name: "Mark on screen" })).toHaveAttribute("aria-pressed", "false");
  });

  it("opens annotated sharing independently of the meeting's screen-share commands", async () => {
    renderClassroom("teacher");
    await waitFor(() => expect(instances).toHaveLength(1));
    const call = instances[0];
    await act(async () => call.emit("videoConferenceJoined", { id: "teacher" }));
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    try {
      fireEvent.click(screen.getByRole("button", { name: "Annotated share" }));
      expect(open).toHaveBeenCalledOnce();
      expect(screen.getByText(/Allow pop-ups for this site/)).toBeVisible();
      expect(call.executeCommand).not.toHaveBeenCalledWith("toggleShareScreen");
    } finally {
      open.mockRestore();
    }
  });

  it("lets a parent join a class with the microphone enabled", async () => {
    renderClassroom("student", vi.fn(), undefined, true);
    await waitFor(() => expect(instances).toHaveLength(1));
    expect(instances[0].options.configOverwrite).toMatchObject({ startWithAudioMuted: false });
  });

  it("opens the screen-share picker from one click and blocks repeated toggle commands", async () => {
    renderClassroom("teacher", vi.fn(), "12345678-1234-1234-1234-123456789abc");
    await waitFor(() => expect(instances).toHaveLength(1));
    const call = instances[0];
    await act(async () => call.emit("videoConferenceJoined", { id: "teacher" }));

    const share = screen.getByRole("button", { name: "Share screen now" });
    fireEvent.click(share);
    fireEvent.click(share);
    expect(call.executeCommand.mock.calls.filter(([command]) => command === "toggleShareScreen")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Opening picker…" })).toBeDisabled();
  });

  it("stages an existing screen share and lets the child enlarge the same call", async () => {
    renderClassroom("student", vi.fn(), "12345678-1234-1234-1234-123456789abc");
    await waitFor(() => expect(instances).toHaveLength(1));
    const call = instances[0];
    fireEvent.click(screen.getByRole("button", { name: /Interactive panel/ }));
    expect(screen.getByRole("button", { name: /Interactive panel/ })).toHaveAttribute("aria-pressed", "true");
    call.getContentSharingParticipants.mockResolvedValue({ sharingParticipantIds: ["teacher"] });
    act(() => call.emit("videoConferenceJoined", { id: "student" }));
    await waitFor(() => expect(call.executeCommand).toHaveBeenLastCalledWith("setTileView", false));
    expect(screen.getByRole("button", { name: /Interactive panel/ })).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(screen.getByRole("button", { name: "Enlarge video" }));
    expect(screen.getByRole("button", { name: "Exit full view" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Enlarge video" })).toBeVisible();
    expect(call.dispose).not.toHaveBeenCalled();
  });
});
