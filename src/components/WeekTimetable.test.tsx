import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ClassSession } from "@/types";
import { CalendarBoard } from "./CalendarBoard";

const make = (over: Partial<ClassSession>) =>
  ({ id: "x", title: "Batch", status: "scheduled", type: "group", duration: 30, childIds: [], teacherId: "b", teacherName: "Bhavika", ...over }) as ClassSession;

// Mon 13 to Sun 19 July 2026.
const sessions = [
  make({ id: "1", date: "2026-07-13", startTime: "16:00", studentNames: ["Lavith"], courseName: "Jr. Reader", teacherId: "v", teacherName: "Vinita" }),
  make({ id: "2", date: "2026-07-14", startTime: "16:00", studentNames: ["Tanvi"], courseName: "Grammar-1" }),
  make({ id: "3", date: "2026-07-19", startTime: "03:30", studentNames: ["Ethan"], courseName: "Phonics" }),
  make({ id: "4", date: "2026-07-20", startTime: "16:00", studentNames: ["Next week"] }),
];
const show = (onSessionClick = vi.fn()) => {
  render(<CalendarBoard timetable sessions={sessions} initialMonth={new Date(2026, 6, 15)} onSessionClick={onSessionClick} />);
  return onSessionClick;
};

describe("weekly timetable", () => {
  it("puts each class in its time row and day column, earliest first, Sunday last", async () => {
    const onSessionClick = show();
    const rows = screen.getAllByRole("row");
    expect(rows).toHaveLength(3);
    expect(rows[1]).toHaveTextContent("3:30 AM –4:00 AM");
    expect(within(rows[1]).getAllByRole("cell")[6]).toHaveTextContent("Ethan(Phonics)Bhavika");
    expect(within(rows[2]).getAllByRole("cell")[0]).toHaveTextContent("Lavith(Jr. Reader)Vinita");
    expect(screen.queryByText("Next week")).not.toBeInTheDocument();
    await userEvent.click(screen.getByText("Tanvi"));
    expect(onSessionClick).toHaveBeenCalledWith(sessions[1]);
  });

  it("shows one teacher, and everyone again in a week that teacher has no classes", async () => {
    show();
    await userEvent.click(screen.getByRole("button", { name: "Vinita" }));
    expect(screen.queryByText("Tanvi")).not.toBeInTheDocument();
    expect(screen.getByText("Lavith")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next week" }));
    expect(screen.getByText("Next week")).toBeInTheDocument();
  });
});
