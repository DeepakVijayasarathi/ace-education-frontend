import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { DocumentChecklist } from "./DocumentChecklist";
import type { ChecklistItem } from "@/api/studentRecords";

const item = (status: "Pending" | "Verified"): ChecklistItem => ({
  requirementId: "r1",
  name: "Birth certificate",
  description: null,
  isMandatory: true,
  document: { id: "d1", fileName: "birth.pdf", sizeBytes: 10, status, rejectionReason: null, uploadedAtUtc: "2026-12-24T00:00:00Z" },
});

describe("DocumentChecklist", () => {
  it("gives a parent no review buttons and no way to replace a verified file", () => {
    render(<DocumentChecklist items={[item("Verified")]} onUpload={vi.fn()} onDownload={vi.fn()} />);

    expect(screen.queryByRole("button", { name: /verify|reject|replace/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download Birth certificate" })).toBeInTheDocument();
  });

  it("does not send a file of the wrong type", () => {
    const onUpload = vi.fn();
    render(<DocumentChecklist items={[item("Pending")]} onUpload={onUpload} onDownload={vi.fn()} />);

    fireEvent.change(screen.getByLabelText("File for Birth certificate"), { target: { files: [new File(["x"], "a.exe")] } });

    expect(onUpload).not.toHaveBeenCalled();
  });

  it("asks staff for a reason before rejecting", async () => {
    const onReview = vi.fn().mockResolvedValue(undefined);
    render(<DocumentChecklist items={[item("Pending")]} onUpload={vi.fn()} onDownload={vi.fn()} onReview={onReview} />);

    fireEvent.click(screen.getByRole("button", { name: /^reject$/i }));
    expect(screen.getByRole("button", { name: "Reject file" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Reason for rejecting"), { target: { value: "Blurry" } });
    fireEvent.click(screen.getByRole("button", { name: "Reject file" }));

    await waitFor(() => expect(onReview).toHaveBeenCalledWith("d1", false, "Blurry"));
  });
});
