import { describe, expect, it } from "vitest";
import type { ApiDemoBooking } from "@/api/demoBookings";
import { bookingToRow } from "./DemoScheduling";

const booking = (over: Partial<ApiDemoBooking>): ApiDemoBooking => ({
  id: "b1", classSessionId: "s1", parentName: "Asha", parentEmail: "a@example.com", parentPhone: null, childName: "Kabir", childAge: 6,
  departmentId: null, departmentName: null, conversionStatus: "DemoScheduled", followUpNotes: null, nextFollowUpOn: null,
  scheduledStartAtUtc: "2027-01-02T04:30:00Z", scheduledEndAtUtc: "2027-01-02T05:00:00Z", meetingRoomId: null, sessionStatus: "Scheduled",
  teacherProfileId: null, teacherName: null, payableAmount: 50, participants: [], ...over,
});

describe("a demo in Demo Scheduling", () => {
  it.each([
    [{}, "demo"],
    [{ sessionStatus: "Cancelled" }, "cancelled"],
    [{ sessionStatus: "TeacherNoShow" }, "noshow"],
    [{ conversionStatus: "NotInterested" as const, sessionStatus: "Cancelled" }, "cancelled"],
    [{ conversionStatus: "DemoCompleted" as const, sessionStatus: "Completed" }, "completed"],
  ])("%o shows as %s", (over, status) => expect(bookingToRow(booking(over)).status).toBe(status));
});
