import { describe, expect, it } from "vitest";
import { DEMO_LEADS, ageNumber, canBookDemo, day, demoLine, demoStageLabel, followUpMessage, indiaDateTime, chatFromNotes, mergeNotes, staffNotes, toCsv, todaysQueue, whatsAppLink, withStaffNotes } from "./shared";

describe("marketing lead helpers", () => {
  it("queues new and overdue leads hottest first, and leaves future ones out", () => {
    expect(todaysQueue(DEMO_LEADS).map((l) => l.id)).toEqual(["demo-1", "demo-2"]);
  });

  it("adds the Indian country code to a ten-digit number only", () => {
    expect(whatsAppLink("98765 00001")).toBe("https://wa.me/919876500001");
    expect(whatsAppLink("+65 8123 4567")).toBe("https://wa.me/6581234567");
    expect(whatsAppLink("12345")).toBeNull();
  });

  it("stops visitor text running as a spreadsheet formula", () => {
    expect(toCsv([['=HYPERLINK("x")', "plain"]])).toBe('"\'=HYPERLINK(""x"")","plain"');
  });

  it("formats a local calendar day", () => {
    expect(day(1, new Date(2026, 11, 31))).toBe("2027-01-01");
  });

  it("writes demo times in India time", () => {
    expect(indiaDateTime("2026-12-30T11:00:00Z")).toBe("Wed 30 Dec, 4:30 PM");
    expect(indiaDateTime("2026-12-30T20:00:00Z")).toBe("Thu 31 Dec, 1:30 AM");
  });

  it("puts a coming demo in the message, and offers a new demo only when none is coming", () => {
    const coming = DEMO_LEADS[2];
    expect(followUpMessage(coming)).toContain(`Zoya's demo class is on ${indiaDateTime(coming.demoAtUtc!)} India time`);
    expect(canBookDemo(coming)).toBe(false);
    const missed = { ...coming, demoAtUtc: "2026-01-05T11:00:00Z" };
    expect(followUpMessage(missed)).not.toContain("5 Jan");
    expect(canBookDemo(missed)).toBe(true);
    expect(demoLine(missed)).toBe("Demo time passed: Mon 5 Jan, 4:30 PM IST");
    expect(demoStageLabel(missed)).toBe("Time has passed, result not recorded");
    expect(canBookDemo({ ...missed, demoStage: "PartiallyPaid" })).toBe(false);
    expect(demoLine({ ...missed, demoStage: "DemoCompleted" })).toBeNull();
  });

  it("treats a booking without a time or stage as cancelled", () => {
    const cancelled = { ...DEMO_LEADS[2], demoAtUtc: null, demoStage: null };
    expect(demoStageLabel(cancelled)).toBe("Demo cancelled");
    expect(demoLine(cancelled)).toBe("Demo cancelled");
    expect(canBookDemo(cancelled)).toBe(true);
    expect(followUpMessage(cancelled)).toContain("choose another time");
  });

  it("keeps both the saved notes and what staff typed", () => {
    expect(mergeNotes("Old", "Old", "Old. Mine")).toBe("Old. Mine");
    expect(mergeNotes("Old", "Old\nBot", "Old")).toBe("Old\nBot");
    expect(mergeNotes("Old", "Old\nBot", "Old. Mine")).toBe("Old\nBot. Mine");
    expect(mergeNotes("Old", "Bot", "Mine")).toBe("Bot\nMine");
  });

  it("reads one clear age only", () => {
    expect(["6", "6 years", "4-6", "18 months", null].map(ageNumber)).toEqual(["6", "6", "", "", ""]);
  });
});

describe("the bot's lines in the notes", () => {
  const bot = [
    "[29 Dec 20:13] WhatsApp: INTERESTED: replied Interested",
    "[29 Dec 20:14] WhatsApp: Course: Maths (no free demo time)",
    "[29 Dec 20:19] WhatsApp: DEMO BOOKED: Fri, 1 Jan at 11:30 AM for Deepan",
    "[30 Dec 09:05] WhatsApp: Looked at their demo class",
  ];

  it("reads them as a chat", () => {
    expect(chatFromNotes(["Prefers evenings", ...bot].join("\n")).map((m) => [m.from, m.text, m.day, m.time])).toEqual([
      ["parent", "INTERESTED", "29 Dec", "8:13 pm"],
      ["bot", "Which course are you interested in?", "29 Dec", "8:14 pm"],
      ["parent", "Maths", "29 Dec", "8:14 pm"],
      ["event", "No free demo time to offer", "29 Dec", "8:14 pm"],
      ["event", "✅ Demo booked: Fri, 1 Jan at 11:30 AM for Deepan", "29 Dec", "8:19 pm"],
      ["event", "Looked at their demo class", "30 Dec", "9:05 am"],
    ]);
  });

  it("keeps them when staff edit their own part", () => {
    const notes = [bot[0], "Called, no answer", bot[1]].join("\n");
    expect(staffNotes(notes)).toBe("Called, no answer");
    expect(withStaffNotes(notes, "Called twice\n")).toBe([bot[0], bot[1], "Called twice\n"].join("\n"));
    expect(staffNotes(withStaffNotes(notes, "Called twice\n"))).toBe("Called twice\n");
    expect(withStaffNotes(notes, "")).toBe([bot[0], bot[1]].join("\n"));
  });
});
