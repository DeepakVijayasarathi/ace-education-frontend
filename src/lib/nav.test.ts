import { describe, expect, it } from "vitest";
import { canOpenPage } from "./nav";

const holding = (...modules: string[]) => (module: string) => modules.includes(module);

describe("canOpenPage", () => {
  it("follows the View permission behind the page, including pages below it", () => {
    expect(canOpenPage("/management/courses", "subadmin", holding("CourseBatchManagement"))).toBe(true);
    expect(canOpenPage("/management/leads", "subadmin", holding("CourseBatchManagement"))).toBe(false);
    expect(canOpenPage("/coordinator/demo-teacher-assignment/42", "subadmin", holding())).toBe(false);
  });

  it("never blocks dashboards, a person's own pages, or the teacher and family portals", () => {
    for (const path of ["/management", "/subadmin/my-leave", "/subadmin/permissions", "/teacher/recordings", "/parent/resources"]) {
      expect(canOpenPage(path, "subadmin", holding())).toBe(true);
    }
  });

  it("knows the pages the API refuses to Admission Team accounts even with the permission", () => {
    expect(canOpenPage("/admission/scholarships", "admission", holding("BillingFinance"))).toBe(false);
    expect(canOpenPage("/subadmin/scholarships", "subadmin", holding("BillingFinance"))).toBe(true);
  });
});
