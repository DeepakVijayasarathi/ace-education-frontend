import { describe, expect, it } from "vitest";
import { splitEvenly } from "./installments";

describe("splitEvenly", () => {
  it("adds up exactly and keeps month ends inside the month", () => {
    const parts = splitEvenly(1000, 3, "2027-01-31");
    expect(parts.map((p) => p.dueDate)).toEqual(["2027-01-31", "2027-02-28", "2027-03-31"]);
    expect(parts.map((p) => p.amount)).toEqual([333.33, 333.33, 333.34]);
  });
});
