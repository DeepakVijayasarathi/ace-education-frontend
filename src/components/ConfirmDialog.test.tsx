import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { ConfirmDialog } from "./ConfirmDialog";

// Same shape as the class-cancel pop-up: Confirm stays off until a reason is typed.
function CancelWithReason({ onConfirm }: { onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState("");
  return (
    <ConfirmDialog
      open
      onOpenChange={() => {}}
      title="Cancel this session?"
      confirmLabel="Cancel Session"
      onConfirm={() => onConfirm(reason)}
      confirmDisabled={reason.trim().length < 3}
    >
      <textarea aria-label="Reason for cancelling" value={reason} onChange={(e) => setReason(e.target.value)} />
    </ConfirmDialog>
  );
}

describe("ConfirmDialog with a reason box", () => {
  it("keeps Confirm off until a reason is typed, then passes it on", () => {
    const onConfirm = vi.fn();
    render(<CancelWithReason onConfirm={onConfirm} />);
    const confirm = screen.getByRole("button", { name: "Cancel Session" });
    expect(confirm).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Reason for cancelling"), { target: { value: "Teacher unwell" } });
    expect(confirm).toBeEnabled();
    fireEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalledWith("Teacher unwell");
  });
});
