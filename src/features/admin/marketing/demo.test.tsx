import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ApiError, apiFetch } from "@/lib/api";
import type { Lead } from "@/api/leads";
import { LeadDrawer } from "./parts";
import { FollowUps } from "./views";
import { DEMO_LEADS, indiaDay, indiaDateTime, sampleSlots } from "./shared";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
  apiFetch: vi.fn(),
}));

const fetchApi = vi.mocked(apiFetch<unknown>);
const lead: Lead = { ...DEMO_LEADS[0], status: "Contacted" };
const [first, second] = sampleSlots(indiaDay(1));
const booked: Lead = { ...lead, status: "DemoBooked", demoBookingId: "b1", demoAtUtc: first.startAtUtc, demoStage: "DemoScheduled" };
let slots = [first, second];
let answer: () => Promise<Lead>;

const show = (over: Partial<Lead> = {}, onChanged = vi.fn()) => {
  render(
    <MemoryRouter initialEntries={["/admin/marketing/queue"]}>
      <LeadDrawer lead={{ ...lead, ...over }} groups={[]} bookDemo onClose={vi.fn()} onChanged={onChanged} />
    </MemoryRouter>
  );
  return onChanged;
};
const calls = (part: string) => fetchApi.mock.calls.filter(([path]) => path.includes(part));
const pickFirst = async () => {
  await screen.findByRole("option", { name: "10:00 AM" });
  fireEvent.change(screen.getByLabelText(/Free time/), { target: { value: first.startAtUtc } });
};

describe("booking a demo from a lead", () => {
  beforeEach(() => {
    slots = [first, second];
    answer = async () => booked;
    fetchApi.mockReset();
    fetchApi.mockImplementation(async (path: string) => {
      if (path.includes("demo-availability")) return slots;
      if (path.endsWith("/departments")) return [{ id: "d1", name: "Phonics", description: null, isActive: true }];
      if (path.endsWith("/demo")) return answer();
      throw new Error(`Unexpected call: ${path}`);
    });
  });

  it("books once, then shows the time, the stage and the admission links", async () => {
    let finish = (_: Lead) => {};
    answer = () => new Promise((resolve) => { finish = resolve; });
    const onChanged = show();
    expect(screen.getByLabelText("Child's name")).toHaveValue("Aarav");
    expect(screen.getByLabelText("Child's name")).toHaveFocus();
    await pickFirst();
    const button = screen.getByRole("button", { name: "Book demo" });
    fireEvent.click(button);
    fireEvent.submit(button.closest("form")!);
    expect(screen.getByRole("button", { name: "Booking…" })).toBeDisabled();
    finish(booked);

    expect(await screen.findByText(`${indiaDateTime(first.startAtUtc)} (India time)`)).toBeInTheDocument();
    expect(calls("/api/leads/")).toHaveLength(1);
    expect(JSON.parse(calls("/api/leads/")[0][1]!.body as string)).toEqual({ childName: "Aarav", childAge: 6, startAtUtc: first.startAtUtc });
    expect(onChanged).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: /Reschedule/ })).toHaveAttribute("href", "/admin/demo-scheduling");
    expect(screen.getByRole("link", { name: /Payment link/ })).toHaveAttribute("href", "/admin/leads");
    expect(screen.queryByRole("button", { name: /Book/ })).toBeNull();
    // The new stage came from the server, so there is nothing left to save.
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
  });

  it("shows the server's message and loads the times again when the time was just taken", async () => {
    answer = async () => {
      slots = [second];
      throw new ApiError(409, "That time was just taken. Please pick another.");
    };
    show();
    await pickFirst();
    fireEvent.click(screen.getByRole("button", { name: "Book demo" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("That time was just taken. Please pick another.");
    await waitFor(() => expect(calls("demo-availability")).toHaveLength(2));
    expect(await screen.findByRole("option", { name: "11:30 AM" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "10:00 AM" })).toBeNull();
    expect(screen.getByRole("button", { name: "Book demo" })).toBeDisabled();
  });

  it("says so when a day has no free times", async () => {
    slots = [];
    show();
    expect(await screen.findByText(/No free times on this day/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Book demo" })).toBeDisabled();
  });

  it("offers another try when the times cannot be loaded, and remembers a day already loaded", async () => {
    fetchApi.mockImplementationOnce(async () => []).mockImplementationOnce(async () => { throw new ApiError(429, "Too many attempts."); });
    show();
    expect(await screen.findByText("Too many attempts.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findByRole("option", { name: "10:00 AM" });
    const before = calls("demo-availability").length;
    const day = screen.getByLabelText("Day");
    fireEvent.change(day, { target: { value: indiaDay(2) } });
    await waitFor(() => expect(calls("demo-availability")).toHaveLength(before + 1));
    fireEvent.change(day, { target: { value: indiaDay(1) } });
    await screen.findByRole("option", { name: "10:00 AM" });
    expect(calls("demo-availability")).toHaveLength(before + 1);
  });

  it("shows a cancelled demo and offers a new one", () => {
    render(
      <MemoryRouter>
        <LeadDrawer lead={{ ...booked, demoAtUtc: null, demoStage: null }} groups={[]} onClose={vi.fn()} onChanged={vi.fn()} />
      </MemoryRouter>
    );
    const section = screen.getByRole("region", { name: "Demo class" });
    expect(section).toHaveTextContent("Demo cancelled");
    expect(section).not.toHaveTextContent("Demo booked");
    fireEvent.click(screen.getByRole("button", { name: "Book demo" }));
    expect(screen.getByLabelText("Child's name")).toBeInTheDocument();
  });

  it("keeps the typed note when the lead changed first, then saves on the new copy", async () => {
    const puts: Record<string, unknown>[] = [];
    fetchApi.mockImplementation(async (_path, init) => {
      puts.push(JSON.parse(init!.body as string));
      if (puts.length === 1) throw new ApiError(409, "This lead was just changed. Check it and save again.");
      return lead;
    });
    const onChanged = vi.fn();
    const onClose = vi.fn();
    const panel = (current: Lead) => (
      <MemoryRouter>
        <LeadDrawer lead={current} groups={[]} onClose={onClose} onChanged={onChanged} />
      </MemoryRouter>
    );
    const { rerender } = render(panel(lead));
    fireEvent.change(screen.getByLabelText("Private notes"), { target: { value: "Prefers evenings" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("This lead was just changed.");
    expect(onChanged).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();

    const newer = { ...booked, updatedAtUtc: new Date(Date.now() + 1000).toISOString(), followUpOn: "2027-01-05" };
    rerender(panel(newer));
    expect(screen.getByLabelText("Private notes")).toHaveValue("Prefers evenings");
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(puts[0]).toMatchObject({ status: "Contacted", updatedAtUtc: lead.updatedAtUtc });
    expect(puts[1]).toMatchObject({ status: "DemoBooked", followUpOn: "2027-01-05", notes: "Prefers evenings", updatedAtUtc: newer.updatedAtUtc });
  });

  it("shows the bot's lines as a chat, and saves them with the staff note", async () => {
    const bot = "[29 Dec 20:13] WhatsApp: Name: Deepak";
    fetchApi.mockResolvedValue(lead);
    render(<MemoryRouter><LeadDrawer lead={{ ...lead, notes: bot }} groups={[]} onClose={vi.fn()} onChanged={vi.fn()} /></MemoryRouter>);
    expect(screen.getByRole("log")).toHaveTextContent("What is your name?");
    expect(screen.getByLabelText("Private notes")).toHaveValue("");
    fireEvent.change(screen.getByLabelText("Private notes"), { target: { value: "Prefers evenings" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(JSON.parse(fetchApi.mock.calls.at(-1)![1]!.body as string).notes).toBe(`${bot}\nPrefers evenings`));
  });

  it("sends a message from the chat, and keeps the text when it was refused", async () => {
    const notes = "[29 Dec 20:13] WhatsApp: Wrote: hello";
    fetchApi.mockRejectedValueOnce(new ApiError(400, "WhatsApp allows a message only within 24 hours.")).mockResolvedValue({ ...lead, notes: `${notes}\n[29 Dec 20:20] WhatsApp: Sent: Is 5 pm fine?` });
    render(<MemoryRouter><LeadDrawer lead={{ ...lead, notes }} groups={[]} onClose={vi.fn()} onChanged={vi.fn()} /></MemoryRouter>);
    const box = screen.getByPlaceholderText("Type a message");
    fireEvent.change(box, { target: { value: " Is 5 pm fine? " } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("24 hours");
    expect(box).toHaveValue(" Is 5 pm fine? ");
    fireEvent.keyDown(box, { key: "Enter" });
    await waitFor(() => expect(screen.getByRole("log")).toHaveTextContent("Is 5 pm fine?"));
    expect(box).toHaveValue("");
    expect(fetchApi.mock.calls.at(-1)).toMatchObject([`/api/leads/${lead.id}/whatsapp-message`, { method: "POST", body: JSON.stringify({ text: "Is 5 pm fine?" }) }]);
  });

  it("keeps a private note typed while a message is being sent", async () => {
    const notes = "[29 Dec 20:13] WhatsApp: Wrote: hello";
    let answered!: (lead: Lead) => void;
    fetchApi.mockReturnValueOnce(new Promise((resolve) => { answered = resolve as typeof answered; }));
    render(<MemoryRouter><LeadDrawer lead={{ ...lead, notes }} groups={[]} onClose={vi.fn()} onChanged={vi.fn()} /></MemoryRouter>);
    fireEvent.change(screen.getByPlaceholderText("Type a message"), { target: { value: "Is 5 pm fine?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    fireEvent.change(screen.getByLabelText("Private notes"), { target: { value: "Prefers evenings" } });
    answered({ ...lead, notes: `${notes}\n[29 Dec 20:20] WhatsApp: Sent: Is 5 pm fine?` });
    await waitFor(() => expect(screen.getByRole("log")).toHaveTextContent("Is 5 pm fine?"));
    expect(screen.getByLabelText("Private notes")).toHaveValue("Prefers evenings");
  });

  it("reloads after a refused quick action, and uses its own last save for the next one", async () => {
    const reload = vi.fn();
    const puts: Record<string, unknown>[] = [];
    const later = new Date(Date.now() + 1000).toISOString();
    fetchApi.mockImplementation(async (_path, init) => {
      puts.push(JSON.parse(init!.body as string));
      if (puts.length === 2) throw new ApiError(409, "This lead was just changed.");
      return { ...lead, updatedAtUtc: later };
    });
    render(<FollowUps leads={[lead]} open={vi.fn()} reload={reload} goto={vi.fn()} integrations={{ meta: false, google: false, alerts: false }} />);
    fireEvent.click(screen.getByRole("button", { name: "3 days" }));
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.getByRole("button", { name: "1 week" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "1 week" }));
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(2));
    expect(puts.map((p) => p.updatedAtUtc)).toEqual([lead.updatedAtUtc, later]);
  });

  it("does not offer a new demo once payment has started", () => {
    show({ demoBookingId: "b1", demoAtUtc: "2026-01-05T11:00:00Z", demoStage: "PaymentPending" });
    expect(screen.getByText("Waiting for payment")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Book/ })).toBeNull();
  });
});

it("shows a parent's new WhatsApp message by itself and keeps what staff are typing", async () => {
  vi.useFakeTimers();
  try {
    const first = "[29 Dec 20:14] WhatsApp: Wrote: Hi";
    fetchApi.mockReset();
    fetchApi.mockImplementation(async (path: string) => {
      if (path === `/api/leads/${lead.id}`)
        return { ...lead, notes: `${first}\n[29 Dec 20:16] WhatsApp: Wrote: Is 5 pm free?\n[29 Dec 20:17] WhatsApp: NOT DELIVERED: Message expired`, updatedAtUtc: new Date().toISOString() };
      return [];
    });
    show({ notes: first });
    fireEvent.change(screen.getByLabelText("Private notes"), { target: { value: "Prefers evenings" } });
    expect(screen.queryByText(/Is 5 pm free/)).toBeNull();
    await act(async () => { await vi.advanceTimersByTimeAsync(8100); });
    expect(screen.getByText(/Is 5 pm free/)).toBeInTheDocument();
    expect(screen.getByText(/was not delivered. Message expired/)).toBeInTheDocument();
    expect(screen.getByLabelText("Private notes")).toHaveValue("Prefers evenings");
  } finally {
    vi.useRealTimers();
  }
});
