import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { apiFetch } from "@/lib/api";
import { FloatingNotes } from "./FloatingNotes";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
  apiFetch: vi.fn(),
}));
vi.mock("@/hooks/useFixedButtonCollision", () => ({ useFixedButtonCollision: () => ({ coversContent: false, coversInteractive: false }) }));

const fetchApi = vi.mocked(apiFetch<unknown>);

describe("FloatingNotes when the server fails", () => {
  beforeEach(() => {
    localStorage.clear();
    fetchApi.mockReset();
  });

  it("offers Retry for loading and saving, and keeps the typed text", async () => {
    let failing = true;
    const note = { id: "n-1", content: "Call school", color: null, sortOrder: 0 };
    fetchApi.mockImplementation(async (path) => {
      if (!path.startsWith("/api/notes")) return [];
      if (failing) throw new Error("Failed to fetch");
      return path === "/api/notes" ? [note] : note;
    });
    render(<FloatingNotes role="student" />);
    fireEvent.click(await screen.findByRole("button", { name: "Open my notes" }));
    expect(await screen.findByText(/Couldn't load your notes/)).toBeInTheDocument();

    failing = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    const text = await screen.findByDisplayValue("Call school");

    failing = true;
    fireEvent.change(text, { target: { value: "Call school at 5" } });
    fireEvent.blur(text);
    expect(await screen.findByText(/Not saved/)).toBeInTheDocument();
    expect(text).toHaveValue("Call school at 5");

    failing = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.queryByText(/Not saved/)).not.toBeInTheDocument());
    const saves = fetchApi.mock.calls.filter(([, init]) => init?.method === "PUT");
    expect(JSON.parse(String(saves[saves.length - 1][1]!.body)).content).toBe("Call school at 5");
  });
});
