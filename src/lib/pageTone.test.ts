import { describe, expect, it } from "vitest";
import { Circle } from "lucide-react";
import { activeNavItem, toneForText, tonesByPath, TONE_COUNT } from "./pageTone";

const item = (to: string) => ({ label: to, to, icon: Circle });
const sections = [{ items: [item("/admin")] }, { title: "A", items: [item("/admin/leads"), item("/admin/leads-old")] }];

describe("pageTone", () => {
  it("gives neighbouring menu items different colours across sections", () => {
    expect([...tonesByPath(sections).values()]).toEqual([0, 1, 2]);
  });
  it("matches the most specific menu item, on whole path segments", () => {
    expect(activeNavItem(sections, "/admin/leads/42")?.to).toBe("/admin/leads");
    expect(activeNavItem(sections, "/admin/leads-old")?.to).toBe("/admin/leads-old");
    expect(activeNavItem(sections, "/teacher")).toBeUndefined();
  });
  it("keeps a label's colour stable and in range", () => {
    expect(toneForText("Scheduled · 12 Jul 2026")).toBe(toneForText("Scheduled · 21 Jul 2026"));
    expect(toneForText("Scheduled")).toBeLessThan(TONE_COUNT);
  });
});
