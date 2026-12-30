import { expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { apiFetch } from "@/lib/api";
import LessonPlans from "./LessonPlans";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
  apiFetch: vi.fn(),
}));

it("asks before Escape throws away a typed lesson plan", async () => {
  vi.mocked(apiFetch<unknown>).mockImplementation(async (path) => {
    if (/batches$/.test(path)) return [{ id: "b-1", name: "Phonics A1", courseName: "Phonics" }];
    return /options/.test(path) ? { sessions: [], levels: [] } : [];
  });
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  render(<LessonPlans canEdit />);
  fireEvent.click(await screen.findByRole("button", { name: /New plan/ }));
  const title = await screen.findByLabelText("Title");
  fireEvent.change(title, { target: { value: "Short vowels" } });

  fireEvent.keyDown(title, { key: "Escape" });
  expect(confirm).toHaveBeenCalledTimes(1);
  expect(screen.getByLabelText("Title")).toHaveValue("Short vowels");

  confirm.mockReturnValue(true);
  fireEvent.keyDown(title, { key: "Escape" });
  expect(screen.queryByLabelText("Title")).not.toBeInTheDocument();
});
