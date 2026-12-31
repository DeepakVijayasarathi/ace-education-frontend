import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { Enquiries, FollowUps, Queue } from "./views";
import { LeadGroups } from "./groups";
import { assignLeadGroup, deleteLeads } from "@/api/leads";
import { DEMO_LEADS, sourceLabel } from "./shared";

vi.mock("@/lib/api", async (original) => ({ ...(await original<typeof import("@/lib/api")>()), apiEnabled: () => true }));
vi.mock("@/api/leads", async (original) => ({ ...(await original<typeof import("@/api/leads")>()), assignLeadGroup: vi.fn(async () => ({ changed: 1, full: 0 })), deleteLeads: vi.fn(async (ids: string[]) => ids.length) }));

const props = { open: vi.fn(), reload: vi.fn(), goto: vi.fn(), integrations: { meta: false, google: false, alerts: false } };
const grouped = [["A", ["Grammar"]], ["B", ["Grammar Level 1"]], ["C", []]].map(([name, groups], i) => ({ ...DEMO_LEADS[0], id: `g${i}`, name: String(name), groups: groups as string[] }));

describe("Lead groups", () => {
  it("lists each group with its size and opens its leads", () => {
    const goto = vi.fn();
    render(<LeadGroups {...props} leads={grouped} goto={goto} />);
    expect(screen.getAllByRole("row")).toHaveLength(3);
    expect(screen.getByText(/1 lead not in any group/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "View leads in Grammar Level 1" }));
    expect(goto).toHaveBeenCalledWith("enquiries?group=Grammar%20Level%201");
  });

  it("adds only the ticked leads that are still shown", async () => {
    const reload = vi.fn(), open = vi.fn();
    render(<Enquiries {...props} leads={grouped} reload={reload} open={open} />);
    fireEvent.click(screen.getByRole("button", { name: "Select all 3" }));
    fireEvent.click(screen.getByLabelText("Select B"));
    expect(open).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Filter by group"), { target: { value: "Grammar" } });
    fireEvent.change(screen.getByLabelText("Group to assign"), { target: { value: "Grammar Level 1" } });
    fireEvent.click(screen.getByRole("button", { name: "Add 1 lead to group" }));
    await waitFor(() => expect(reload).toHaveBeenCalled());
    expect(assignLeadGroup).toHaveBeenCalledWith(["g0"], "Grammar Level 1", false);
  });

  it("makes a new group, and removes leads from one", async () => {
    render(<Enquiries {...props} leads={grouped} />);
    fireEvent.click(screen.getByLabelText("Select A"));
    const choose = screen.getByLabelText("Group to assign");
    fireEvent.change(choose, { target: { value: screen.getByRole<HTMLOptionElement>("option", { name: "+ New group…" }).value } });
    fireEvent.change(screen.getByLabelText("New group name"), { target: { value: " Summer; camp " } });
    fireEvent.click(screen.getByRole("button", { name: "Add 1 lead to group" }));
    await waitFor(() => expect(assignLeadGroup).toHaveBeenCalledWith(["g0"], "Summer camp", false));
    await waitFor(() => expect(screen.queryByLabelText("Group to assign")).toBeNull());

    fireEvent.click(screen.getByLabelText("Select A"));
    fireEvent.change(screen.getByLabelText("Group to assign"), { target: { value: "Grammar" } });
    fireEvent.click(screen.getByRole("button", { name: "Remove 1 lead from group" }));
    await waitFor(() => expect(assignLeadGroup).toHaveBeenCalledWith(["g0"], "Grammar", true));
  });
});

describe("Deleting leads", () => {
  it("asks first, and wants the number typed for a long list", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const { unmount } = render(<Enquiries {...props} leads={grouped} />);
    fireEvent.click(screen.getByLabelText("Select B"));
    fireEvent.click(screen.getByRole("button", { name: "Delete 1 lead" }));
    expect(deleteLeads).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Delete 1 lead" }));
    await waitFor(() => expect(deleteLeads).toHaveBeenCalledWith(["g1"]));
    unmount();

    vi.mocked(deleteLeads).mockClear();
    const prompt = vi.spyOn(window, "prompt").mockReturnValue("yes");
    render(<Enquiries {...props} leads={Array.from({ length: 21 }, (_, i) => ({ ...DEMO_LEADS[0], id: `d${i}` }))} />);
    fireEvent.click(screen.getByRole("button", { name: "Select all 21" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete 21 leads" }));
    expect(deleteLeads).not.toHaveBeenCalled();
    prompt.mockReturnValue("21");
    fireEvent.click(screen.getByRole("button", { name: "Delete 21 leads" }));
    await waitFor(() => expect(deleteLeads).toHaveBeenCalledTimes(1));
    vi.restoreAllMocks();
  });
});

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
