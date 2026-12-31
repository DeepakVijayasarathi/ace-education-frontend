import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { apiFetch } from "@/lib/api";
import WhatsAppCampaigns from "./WhatsAppCampaigns";
import { DEMO_GROUPS, DEMO_MESSAGES, DEMO_OVERVIEW, DEMO_TEMPLATES, STARTERS, previewText, templateName, templateProblem, unknownTokens, waitingText } from "./whatsappCampaignShared";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
  apiFetch: vi.fn(),
}));

const fetchApi = vi.mocked(apiFetch<unknown>);
let overview = DEMO_OVERVIEW;

const show = () =>
  render(
    <MemoryRouter>
      <WhatsAppCampaigns />
    </MemoryRouter>
  );

async function pick(label: string, option: string | RegExp) {
  fireEvent.keyDown(await screen.findByLabelText(label), { key: "Enter" });
  fireEvent.click(await screen.findByRole("option", { name: option }));
}

describe("WhatsAppCampaigns", () => {
  beforeEach(() => {
    vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
    Element.prototype.scrollIntoView = vi.fn();
    overview = DEMO_OVERVIEW;
    fetchApi.mockReset();
    fetchApi.mockImplementation(async (path: string) => {
      if (path.endsWith("/templates")) return DEMO_TEMPLATES;
      if (path.includes("/audience")) return { willReceive: 12, noValidPhone: 2, optedOut: 0, sameNumber: 0 };
      if (path === "/api/batches") return [];
      if (path.endsWith("/lead-groups")) return DEMO_GROUPS;
      if (path.includes("/messages")) return [];
      return overview;
    });
  });

  it("explains what is missing and blocks new messages until WhatsApp is connected", async () => {
    overview = { ...DEMO_OVERVIEW, canSend: false, campaigns: [] };
    show();
    expect(await screen.findByText(/WhatsApp is not connected yet/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New message" })).toBeDisabled();
  });

  it("sends a campaign only after consent and a confirmation showing how many people", async () => {
    show();
    await screen.findByText("New Year holiday notice");
    fireEvent.click(screen.getByRole("button", { name: "New message" }));
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: "Holiday" } });
    await pick("Template", /holiday notice/);
    fireEvent.change(screen.getByLabelText("Blank {{2}}"), { target: { value: "1 January" } });
    expect(screen.getByTestId("wa-preview")).toHaveTextContent("Dear Meera, there are no classes on 1 January.");
    expect(await screen.findByText("12 people")).toBeInTheDocument();

    const send = screen.getByRole("button", { name: "Send now" });
    expect(send).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: /These people agreed/ }));
    expect(send).toBeEnabled();
    fireEvent.click(send);

    const dialog = await screen.findByRole("dialog", { name: "Send to 12 people now?" });
    expect(fetchApi.mock.calls.some(([, init]) => init?.method === "POST")).toBe(false);
    fireEvent.click(within(dialog).getByRole("button", { name: "Send now" }));

    await waitFor(() => expect(fetchApi.mock.calls.some(([, init]) => init?.method === "POST")).toBe(true));
    const body = JSON.parse(String(fetchApi.mock.calls.find(([, init]) => init?.method === "POST")![1]!.body));
    expect(body).toMatchObject({
      name: "Holiday", trigger: "Once", audience: "ActiveParents", templateName: "holiday_notice", templateLanguage: "en",
      variables: { "1": "{parent_name}", "2": "1 January" }, consentConfirmed: true,
    });
    expect(body.scheduledAtUtc).toBeUndefined();
  });

  it("offers fee details for a fee reminder and refuses them elsewhere", async () => {
    show();
    await screen.findByText("New Year holiday notice");
    fireEvent.click(screen.getByRole("button", { name: "New message" }));
    fireEvent.click(screen.getByRole("radio", { name: /Fee reminder/ }));
    await pick("Template", /fee reminder/);
    fireEvent.click(screen.getByRole("button", { name: "Add Amount due to blank 2" }));
    expect(screen.getByLabelText("Blank {{2}}")).toHaveValue("{amount}");
    fireEvent.click(screen.getByRole("radio", { name: /New enquiry/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("{amount} is not available");
  });

  it("switches on a demo reminder with the demo details", async () => {
    show();
    await screen.findByText("New Year holiday notice");
    fireEvent.click(screen.getByRole("button", { name: "New message" }));
    fireEvent.click(screen.getByRole("radio", { name: /Demo reminder/ }));
    expect(screen.getByLabelText("Send")).toHaveValue(2);
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: "Demo" } });
    await pick("Template", /demo reminder/);
    ["Child name", "Demo date", "Demo time", "Demo link"].forEach((label, i) =>
      fireEvent.click(screen.getByRole("button", { name: `Add ${label} to blank ${i + 2}` })));
    expect(screen.getByTestId("wa-preview")).toHaveTextContent(
      "Hello Meera, Kabir's demo class with ACE Education (I) is on Mon, 4 Jan at 4:30 PM (India time). Join here: https://example.com/demo See you there!");
    fireEvent.click(screen.getByRole("checkbox", { name: /These people agreed/ }));
    fireEvent.click(screen.getByRole("button", { name: "Switch on" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Switch on" }));
    await waitFor(() => expect(fetchApi.mock.calls.some(([, init]) => init?.method === "POST")).toBe(true));
    expect(JSON.parse(String(fetchApi.mock.calls.find(([, init]) => init?.method === "POST")![1]!.body))).toMatchObject({
      trigger: "DemoReminder", offset: 2, asksDetails: false,
      variables: { "1": "{parent_name}", "2": "{child_name}", "3": "{demo_date}", "4": "{demo_time}", "5": "{demo_link}" },
    });
  });

  it("asks for details only with a template that has a Yes button", async () => {
    show();
    fireEvent.mouseDown(await screen.findByRole("tab", { name: "Automations (4)" }));
    fireEvent.click(screen.getByRole("button", { name: "Set it up" }));
    expect(screen.getByRole("checkbox", { name: /ask for their name and details/ })).toBeChecked();
    fireEvent.change(screen.getByLabelText(/^Name/), { target: { value: "Demo offer" } });
    await screen.findByText("12 people");
    await pick("Template", /holiday notice/);
    expect(screen.getByText(/choose a template with two buttons/)).toBeInTheDocument();
    await pick("Template", /are you interested/);
    expect(screen.getByTestId("wa-preview")).toHaveTextContent("What is your name?");
    expect(screen.getByTestId("wa-preview")).toHaveTextContent("Your free demo class is booked!");
    fireEvent.click(screen.getByRole("checkbox", { name: /These people agreed/ }));
    fireEvent.click(screen.getByRole("button", { name: "Send now" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Send now" }));
    await waitFor(() => expect(fetchApi.mock.calls.some(([, init]) => init?.method === "POST")).toBe(true));
    expect(JSON.parse(String(fetchApi.mock.calls.find(([, init]) => init?.method === "POST")![1]!.body))).toMatchObject({ asksDetails: true });
  });

  it("shows Meta's answer for each template and sends a new one for approval", async () => {
    show();
    fireEvent.mouseDown(await screen.findByRole("tab", { name: "Templates" }));
    expect(await screen.findByText("Waiting for Meta")).toBeInTheDocument();
    expect(screen.getByText(/Meta's reason: tag content mismatch/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "New template" }));
    fireEvent.click(screen.getByRole("button", { name: "Holiday notice" }));
    fireEvent.change(screen.getByLabelText("Example for {{2}}"), { target: { value: "26 January" } });
    expect(screen.getByTestId("wt-preview")).toHaveTextContent("Dear Meera, there are no classes on 26 January.");
    fireEvent.click(screen.getByRole("button", { name: "Send for approval" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Send for approval" }));
    await waitFor(() => expect(fetchApi.mock.calls.some(([path, init]) => path === "/api/whatsapp/campaigns/templates" && init?.method === "POST")).toBe(true));
    expect(JSON.parse(String(fetchApi.mock.calls.find(([, init]) => init?.method === "POST")![1]!.body)))
      .toMatchObject({ name: "holiday_notice", category: "UTILITY", language: "en", examples: ["Meera", "26 January"], quickReplies: [] });
  });

  it("follows Meta's template rules, and every ready example passes them", () => {
    for (const s of STARTERS) expect(templateProblem({ ...s.template, name: templateName(s.title) })).toBeNull();
    const good = { ...STARTERS[0].template, name: "x" };
    expect(templateProblem({ ...good, body: "{{1}} hi" })).toMatch(/words before/);
    expect(templateProblem({ ...good, body: "Hi {{2}} there" })).toMatch(/Number the blanks/);
    expect(templateProblem({ ...good, examples: [""] })).toMatch(/example for every blank/);
    expect(templateName("Are you interested?")).toBe("are_you_interested");
  });

  it("sends to one lead group", async () => {
    const user = userEvent.setup();
    show();
    await screen.findByText("New Year holiday notice");
    fireEvent.click(screen.getByRole("button", { name: "New message" }));
    await pick("Send to", "Leads");
    await user.click(screen.getByLabelText("Lead group"));
    await user.click(await screen.findByText(/^Grammar/));
    await waitFor(() => expect(fetchApi).toHaveBeenCalledWith("/api/whatsapp/campaigns/audience?audience=Leads&leadGroup=Grammar"));
  });

  it("sends to several lead groups at once", async () => {
    const user = userEvent.setup();
    show();
    await screen.findByText("New Year holiday notice");
    fireEvent.click(screen.getByRole("button", { name: "New message" }));
    await pick("Send to", "Leads");
    await user.click(screen.getByLabelText("Lead group"));
    await user.click(await screen.findByText(/^Grammar/));
    await user.click(screen.getByText(/^Junior Readers/));
    await waitFor(() =>
      expect(fetchApi).toHaveBeenCalledWith("/api/whatsapp/campaigns/audience?audience=Leads&leadGroup=Grammar%3B+Junior+Readers")
    );
  });

  it("pauses an automation", async () => {
    show();
    fireEvent.mouseDown(await screen.findByRole("tab", { name: "Automations (4)" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Pause" })[0]);
    await waitFor(() =>
      expect(fetchApi).toHaveBeenCalledWith("/api/whatsapp/campaigns/d3/status", { method: "PUT", body: JSON.stringify({ status: "Paused" }) })
    );
  });

  it("says why a campaign is waiting and lets staff try again now", async () => {
    const [first] = DEMO_OVERVIEW.campaigns;
    const waiting = { ...first, trigger: "Once" as const, status: "Sending" as const };
    overview = { ...DEMO_OVERVIEW, campaigns: [{ ...waiting, id: "h1", lastError: "On hold: 40 of the last 100 messages failed." }, { ...waiting, id: "h2", lastError: "Payment issue." }] };
    show();
    expect(await screen.findByText("On hold: 40 of the last 100 messages failed.")).toBeInTheDocument();
    expect(screen.getByText("Waiting. WhatsApp said: Payment issue. It tries again every 5 minutes.")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Try again now" })[0]);
    await waitFor(() => expect(fetchApi).toHaveBeenCalledWith("/api/whatsapp/campaigns/h1/status", { method: "PUT", body: JSON.stringify({ status: "Sending" }) }));
  });

  it("retries blocked people only after a confirmation that shows the message", async () => {
    const done = { ...DEMO_OVERVIEW.campaigns[0], trigger: "Once" as const, status: "Completed" as const, retryFromUtc: "2027-01-01T05:00:00Z" };
    overview = { ...DEMO_OVERVIEW, campaigns: [{ ...done, id: "r1", retryable: 7 }, { ...done, id: "r2", retryable: 3, autoRetry: true }, { ...done, id: "r3" }] };
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Retry failed (7)" }));
    const dialog = await screen.findByRole("dialog", { name: "Try 7 people again?" });
    expect(dialog).toHaveTextContent("check that its dates will still be right");
    expect(fetchApi.mock.calls.some(([, init]) => init?.method === "PUT")).toBe(false);
    fireEvent.click(within(dialog).getByRole("button", { name: "Try them again" }));
    await waitFor(() => expect(fetchApi).toHaveBeenCalledWith("/api/whatsapp/campaigns/r1/auto-retry", { method: "PUT", body: JSON.stringify({ on: true }) }));
    fireEvent.click(screen.getByText("Don't retry"));
    await waitFor(() => expect(fetchApi).toHaveBeenCalledWith("/api/whatsapp/campaigns/r2/auto-retry", { method: "PUT", body: JSON.stringify({ on: false }) }));
  });

  it("shows an error with a retry", async () => {
    fetchApi.mockRejectedValueOnce(new Error("down"));
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Retry" }));
    expect(await screen.findByText("New Year holiday notice")).toBeInTheDocument();
  });

  it("keeps unfilled blanks visible in the preview", () => {
    expect(previewText("Hi {{1}}, {{2}}", { "1": "{parent_name} ji" })).toBe("Hi Meera ji, {{2}}");
    expect(unknownTokens("{parent_name} {amount}", "Once", "Leads")).toEqual(["amount"]);
  });
});

describe("people in a campaign", () => {
  const person = (n: number, change: object) => ({ ...DEMO_MESSAGES[1], id: `p${n}`, name: `Person ${n}`, phone: `9198000${1000 + n}`, status: "Pending", ...change });
  const limit = "This message was not delivered to maintain healthy ecosystem engagement.";
  const people = Array.from({ length: 60 }, (_, i) => person(i, i >= 57 ? { status: "Failed", error: limit } : {}));

  it("filters by status, pages the list and starts each filter on page 1", async () => {
    fetchApi.mockImplementation(async (path: string) => (path.includes("/messages") ? people : path.endsWith("/templates") ? DEMO_TEMPLATES : DEMO_OVERVIEW));
    show();
    await screen.findByText("New Year holiday notice");
    fireEvent.click(screen.getAllByRole("button", { name: "See people" })[0]);
    const dialog = within(await screen.findByRole("dialog"));
    expect(await dialog.findByText("Showing 1–25 of 60")).toBeInTheDocument();
    fireEvent.click(dialog.getByRole("button", { name: "Next page" }));
    expect(dialog.getByText("Showing 26–50 of 60")).toBeInTheDocument();

    fireEvent.click(dialog.getByRole("button", { name: "Waiting (57)" }));
    expect(dialog.getByText("Showing 1–25 of 57")).toBeInTheDocument();
    fireEvent.click(dialog.getByRole("button", { name: "Failed (3)" }));
    expect(dialog.getByText("Showing 1–3 of 3")).toBeInTheDocument();
    expect(dialog.getAllByText(/limit for marketing messages/).length).toBeGreaterThan(0);
    expect(dialog.getByRole("button", { name: "Read (0)" })).toBeDisabled();

    fireEvent.change(dialog.getByPlaceholderText("Search by name or number…"), { target: { value: "person 58" } });
    expect(dialog.getByText("Showing 1–1 of 1")).toBeInTheDocument();
  });
});

describe("waitingText", () => {
  it("explains a hold caused by WhatsApp's marketing limit, without the wrong 5 minutes", () => {
    const text = waitingText(
      "On hold: 32 of the last 100 messages failed. Most common reason: This message was not delivered to maintain healthy ecosystem engagement. A few will be tried again in an hour."
    );
    expect(text).toContain("WhatsApp blocked 32 of the last 100 messages.");
    expect(text).toContain("About an hour after it stopped");
    expect(text).not.toMatch(/ecosystem|5 minutes/);
  });

  it("keeps the reason for other holds, and the right wait for other problems", () => {
    expect(waitingText("On hold: 25 of the last 50 messages failed. Most common reason: Payment issue. A few will be tried again in an hour.")).toContain("Payment issue. About an hour");
    expect(waitingText("WhatsApp's daily limit of 250 people is reached. The rest go out by themselves as it frees up.")).not.toContain("5 minutes");
    expect(waitingText("Trying again now.")).toBe("Trying again now.");
    expect(waitingText("Payment issue.")).toBe("Waiting. WhatsApp said: Payment issue. It tries again every 5 minutes.");
  });
});
