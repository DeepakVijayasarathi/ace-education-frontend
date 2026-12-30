import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

const getChildResults = vi.fn();
vi.mock("@/api/academics", () => ({
  getChildResults: (id: string) => getChildResults(id),
  downloadReportCard: vi.fn(),
  downloadCertificate: vi.fn(),
}));
vi.mock("@/lib/api", async (original) => ({ ...(await original<typeof import("@/lib/api")>()), apiEnabled: () => true }));

import { ChildResults } from "./ChildResults";

describe("ChildResults", () => {
  it("shows the child's marks, grade and own rank", async () => {
    getChildResults.mockResolvedValue({
      childId: "c1",
      childName: "Asha Rao",
      upcoming: [],
      certificates: [],
      reportCards: [
        {
          childId: "c1", childName: "Asha Rao", batchId: "b1", batchName: "B1", courseName: "Phonics",
          total: 45, maxTotal: 50, percent: 90, grade: "A+", rank: 1, rankOutOf: 4,
          rows: [{ examId: "e1", title: "Test 1", scheduledOn: "2027-01-10", maxMarks: 50, marks: 45, absent: false, grade: "A+", remarks: null }],
        },
      ],
    });
    render(<ChildResults childId="c1" />);

    expect(await screen.findByText("Test 1")).toBeTruthy();
    expect(screen.getByText(/Rank 1 of 4/)).toBeTruthy();
    expect(screen.getByText("45/50")).toBeTruthy();
    expect(getChildResults).toHaveBeenCalledWith("c1");
  });
});
