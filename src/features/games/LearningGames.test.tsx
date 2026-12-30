import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import LearningGames from "./LearningGames";
import { GAMES } from "./engine";

vi.mock("@/state/session", () => ({
  useSession: () => ({ role: "student", activeChildId: "", userName: "Test", children: [] }),
}));

const open = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <LearningGames />
    </MemoryRouter>
  );

describe("LearningGames", () => {
  it("opens a game from the hub and returns", () => {
    open("/student/games");
    fireEvent.click(screen.getByRole("button", { name: "Play Grammar, Easy" }));
    expect(screen.getByText("Question 1 of 8")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /All games/ }));
    expect(screen.getByRole("button", { name: "Play Memory Match, Challenge" })).toBeInTheDocument();
  });

  it.each(GAMES.flatMap((g) => [`${g.id}&level=easy`, `${g.id}&level=hard`]))("renders %s", (query) => {
    open(`/student/games?game=${query}`);
    expect(screen.getByRole("button", { name: /All games/ })).toBeInTheDocument();
  });

  it("plays memory match to the end and saves the score", () => {
    vi.useFakeTimers();
    open("/student/games?game=memory&level=easy");
    const cards = () => screen.getAllByRole("button").filter((b) => !b.textContent?.includes("All games"));
    const seen = new Map<string, number[]>();
    // Learn each face, then match the pairs.
    for (let i = 0; i < 8; i += 2) {
      for (const at of [i, i + 1]) {
        fireEvent.click(cards()[at]);
        const face = cards()[at].textContent!;
        seen.set(face, [...(seen.get(face) ?? []), at]);
      }
      act(() => void vi.advanceTimersByTime(1500));
    }
    for (const [a, b] of seen.values()) {
      if ((cards()[a] as HTMLButtonElement).disabled) continue;
      fireEvent.click(cards()[a]);
      fireEvent.click(cards()[b]);
      act(() => void vi.advanceTimersByTime(1500));
    }
    act(() => void vi.advanceTimersByTime(1500));
    expect(screen.getByText(/Best score:/)).toBeInTheDocument();
    expect(localStorage.getItem("ace.games.best.v1:student:Test")).toContain("memory.easy");
    vi.useRealTimers();
  });
});
