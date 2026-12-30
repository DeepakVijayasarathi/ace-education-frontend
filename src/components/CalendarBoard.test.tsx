import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ClassSession } from "@/types";
import { CalendarBoard } from "./CalendarBoard";
import { SESSION_STATUS_COLOR, SESSION_STATUS_TEXT } from "./StatusBadge";

const session = (id: string, date: string, status: ClassSession["status"], title = id) =>
  ({ id, date, status, title, startTime: "16:30" }) as ClassSession;

const july = new Date(2026, 6, 1);

describe("CalendarBoard", () => {
  it("opens a day's classes from the keyboard and reports the one picked", async () => {
    const user = userEvent.setup();
    const onSessionClick = vi.fn();
    const sessions = [session("a", "2026-07-09", "scheduled", "Phonics"), session("b", "2026-07-09", "demo", "Maths demo")];
    render(<CalendarBoard sessions={sessions} initialMonth={july} onSessionClick={onSessionClick} />);

    screen.getByLabelText("Thursday, Jul 9: 2 classes").focus();
    await user.keyboard("{Enter}");
    await user.click(document.querySelector('[role="dialog"] button[title="Maths demo"]')!);

    expect(onSessionClick).toHaveBeenCalledWith(sessions[1]);
  });

  it("names a holiday and does not count the classes it cancelled", () => {
    const sessions = [session("holiday-1", "2026-07-14", "holiday", "Founders Day"), session("c", "2026-07-14", "holiday")];
    render(<CalendarBoard sessions={sessions} initialMonth={july} />);
    expect(screen.getByLabelText("Tuesday, Jul 14: holiday, Founders Day")).toBeInTheDocument();
  });

  it("has a text colour for every status, white only on the red", () => {
    expect(Object.keys(SESSION_STATUS_TEXT)).toEqual(Object.keys(SESSION_STATUS_COLOR));
    const white = Object.entries(SESSION_STATUS_TEXT).filter(([, c]) => c === "text-white");
    expect(white).toEqual([["cancelled", "text-white"]]);
  });
});
