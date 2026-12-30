/**
 * Steps of the "Can't hear?" sound check (live, 16 Nov 2026: two classes were cancelled because
 * children couldn't hear the teacher, though her voice reached their devices -- the class
 * recordings had it -- and rejoining never helped). A test beep played by this page tells apart
 * "this device makes no sound at all" from "the device works but the class audio isn't playing".
 */
export type SoundCheckStep = "start" | "asked" | "device" | "class";

export function nextSoundCheckStep(step: SoundCheckStep, event: "played" | "heard" | "not-heard" | "again"): SoundCheckStep {
  if (event === "again") return "start";
  if (event === "played") return "asked";
  if (step !== "asked") return step;
  return event === "heard" ? "class" : "device";
}

/** What to try when the test beep wasn't heard: the device itself is silent. */
export const DEVICE_SOUND_TIPS = [
  "Turn the volume up (press the volume-up button on the side of the phone or tablet).",
  "Switch off silent / Do Not Disturb mode.",
  "Disconnect Bluetooth earphones or speakers you aren't using — the sound may be going there.",
  "Close other apps or tabs playing sound (YouTube, games, a WhatsApp call).",
] as const;

/** What to try when the beep was heard but the class isn't: the class sound isn't playing. */
export const CLASS_SOUND_TIPS = [
  "Tap once anywhere on the class video — some phones, iPads and Macs only play class sound after a tap.",
  "If there's still no sound, tap Refresh class below.",
  "Still nothing? Join from Google Chrome, or from another phone or laptop.",
] as const;
