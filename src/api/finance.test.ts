import { describe, expect, it } from "vitest";
import { expenseQuery } from "./finance";

describe("expenseQuery", () => {
  it("leaves out empty filters and encodes the rest", () => {
    expect(expenseQuery({ from: "", search: "  " })).toBe("");
    expect(expenseQuery({ from: "2026-12-01", search: "a&b" })).toBe("?from=2026-12-01&search=a%26b");
  });
});
