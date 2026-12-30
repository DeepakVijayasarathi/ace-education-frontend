import { describe, expect, it } from "vitest";
import { LayoutDashboard } from "lucide-react";
import { applyMenuOrder } from "./menuOrder";

const item = (to: string) => ({ label: to, to, icon: LayoutDashboard });
const sections = [{ items: [item("/a")] }, { title: "B", items: [item("/b"), item("/c"), item("/d")] }];

describe("applyMenuOrder", () => {
  it("keeps the default grouped menu when nothing is saved", () => {
    expect(applyMenuOrder(sections, [])).toBe(sections);
  });

  it("puts saved items first in the saved order, then the rest in default order", () => {
    const [only] = applyMenuOrder(sections, ["/c", "/a", "/gone"]);
    expect(only.items.map((i) => i.to)).toEqual(["/c", "/a", "/b", "/d"]);
  });
});
