import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { Enquiries, FollowUps, Queue } from "./views";
import { DEMO_LEADS, sourceLabel } from "./shared";

describe("FollowUps", () => {
  it("shows a long list in parts", () => {
    const leads = Array.from({ length: 60 }, (_, i) => ({ ...DEMO_LEADS[0], id: `x${i}`, name: `Parent ${i}`, followUpOn: null }));
    render(<FollowUps leads={leads} open={vi.fn()} reload={vi.fn()} goto={vi.fn()} integrations={{ meta: false, google: false, alerts: false }} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(25);
    fireEvent.click(screen.getByRole("button", { name: "Show more (35 left)" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(50);
    fireEvent.click(screen.getByRole("button", { name: "Show more (10 left)" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(60);
    expect(screen.queryByRole("button", { name: /Show more/ })).toBeNull();
  });

  it("filters enquiries by group, matching the whole name", () => {
    const leads = [["A", ["Grammar"]], ["B", ["Grammar Level 1"]], ["C", []]].map(([name, groups], i) => ({ ...DEMO_LEADS[0], id: `g${i}`, name: String(name), groups: groups as string[] }));
    render(<Enquiries leads={leads} open={vi.fn()} reload={vi.fn()} goto={vi.fn()} integrations={{ meta: false, google: false, alerts: false }} />);
    expect(screen.getAllByRole("row")).toHaveLength(4);
    fireEvent.change(screen.getByLabelText("Filter by group"), { target: { value: "Grammar" } });
    expect(screen.getAllByRole("row")).toHaveLength(2);
    expect(screen.getByRole("option", { name: "Grammar (1)" })).toBeInTheDocument();
  });

  it("opens the booking form instead of only changing the stage", () => {
    const open = vi.fn();
    render(<FollowUps leads={[DEMO_LEADS[1]]} open={open} reload={vi.fn()} goto={vi.fn()} integrations={{ meta: false, google: false, alerts: false }} />);
    fireEvent.click(screen.getByRole("button", { name: "Book demo" }));
    expect(open).toHaveBeenCalledWith("demo-2", true);
  });

  it("shows only today's demos under Demos today", () => {
    render(<Queue leads={DEMO_LEADS} open={vi.fn()} reload={vi.fn()} goto={vi.fn()} integrations={{ meta: false, google: false, alerts: false }} />);
    fireEvent.click(screen.getByRole("button", { name: /Demos today/ }));
    expect(screen.getByRole("button", { name: "Rohan Mehta" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Sara Khan" })).toBeNull();
    expect(screen.getByText(/6:00 PM IST/)).toBeInTheDocument();
  });

  it("finds an enquiry by the child's name", () => {
    render(<Enquiries leads={DEMO_LEADS} open={vi.fn()} reload={vi.fn()} goto={vi.fn()} integrations={{ meta: false, google: false, alerts: false }} />);
    fireEvent.change(screen.getByLabelText("Search enquiries"), { target: { value: "zoya" } });
    expect(screen.getAllByRole("row")).toHaveLength(2);
  });

  it("names people taken from WhatsApp groups", () => expect(sourceLabel("whatsapp_group")).toBe("WhatsApp group"));
});
