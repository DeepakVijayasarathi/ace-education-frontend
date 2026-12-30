import { describe, expect, it } from "vitest";
import { nextSoundCheckStep } from "./soundCheck";

describe("nextSoundCheckStep", () => {
  it("asks after the test beep plays", () => {
    expect(nextSoundCheckStep("start", "played")).toBe("asked");
  });

  it("goes to device tips when the beep wasn't heard, class tips when it was", () => {
    expect(nextSoundCheckStep("asked", "not-heard")).toBe("device");
    expect(nextSoundCheckStep("asked", "heard")).toBe("class");
  });

  it("ignores an answer before the beep played, and 'again' always restarts", () => {
    expect(nextSoundCheckStep("start", "heard")).toBe("start");
    expect(nextSoundCheckStep("device", "again")).toBe("start");
    expect(nextSoundCheckStep("class", "again")).toBe("start");
  });
});
