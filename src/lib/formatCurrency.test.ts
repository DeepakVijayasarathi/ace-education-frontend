import { describe, expect, it } from "vitest";
import { formatCurrency } from "./utils";

describe("formatCurrency", () => {
  it("keeps whole amounts short", () => {
    expect(formatCurrency(1300)).toBe("₹1,300");
    expect(formatCurrency(1299.9999999)).toBe("₹1,300");
  });
  it("never rounds away the paise or cents", () => {
    expect(formatCurrency(99.5, "USD")).toBe("$99.50");
    expect(formatCurrency(1234.56)).toBe("₹1,234.56");
  });
});
