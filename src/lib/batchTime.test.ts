import { describe, expect, it } from "vitest";
import { slotFromUtc, slotToApi } from "./batchTime";

describe("batch times", () => {
  it("sends India slots as UTC, moving the weekday back before 5:30 AM", () => {
    expect(slotToApi(1, "17:00", null)).toEqual({ dayOfWeek: 1, startTimeUtc: "11:30:00" });
    expect(slotToApi(0, "03:00", "")).toEqual({ dayOfWeek: 6, startTimeUtc: "21:30:00" });
  });

  it("sends and reads slots on the batch's own clock when it has a zone", () => {
    expect(slotToApi(0, "17:00", "America/New_York")).toEqual({ dayOfWeek: 0, startTimeUtc: "17:00:00" });
    expect(slotFromUtc("2027-03-07T22:00:00Z", "America/New_York")).toEqual({ day: 0, time: "17:00" });
    expect(slotFromUtc("2027-03-14T21:00:00Z", "America/New_York")).toEqual({ day: 0, time: "17:00" });
  });
});
