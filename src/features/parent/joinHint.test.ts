import { describe, expect, it } from "vitest";
import type { ClassSession } from "@/types";
import { joinHint } from "./utils";

const session = (status: string) =>
  ({ id: "s1", status, date: "2030-01-05", startTime: "10:00", duration: 30 }) as unknown as ClassSession;

describe("joinHint", () => {
  it("never says a closed class is ready to join", () => {
    expect(joinHint(session("cancelled"))).toBe("This class was cancelled");
    expect(joinHint(session("rescheduled"))).toBe("This class was moved to another time");
    expect(joinHint(session("completed"))).toBe("This class has ended");
  });
});
