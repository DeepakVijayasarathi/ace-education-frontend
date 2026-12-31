import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { listLeaveAllowances } from "@/api/academicOps";
import { listIntegrations, updateIntegration } from "@/api/integrations";
import { listPayoutRates, savePayoutRate } from "@/api/payouts";
import { getSettings, updateSettings, type ApiSetting } from "@/api/settings";
import { ApiError } from "@/lib/api";
import AdminSettings from "./Settings";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
}));
vi.mock("@/api/settings", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/settings")>()),
  getSettings: vi.fn(),
  updateSettings: vi.fn(),
}));
vi.mock("@/api/payouts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/payouts")>()),
  listPayoutRates: vi.fn(),
  savePayoutRate: vi.fn(),
}));
vi.mock("@/api/academicOps", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/academicOps")>()),
  listLeaveAllowances: vi.fn(),
}));
vi.mock("@/api/batches", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/batches")>()),
  listTeacherOptions: vi.fn().mockResolvedValue([]),
}));
vi.mock("@/api/integrations", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/integrations")>()),
  listIntegrations: vi.fn(),
  updateIntegration: vi.fn(),
  createIntegration: vi.fn(),
}));
vi.mock("@/state/session", () => ({ useSession: () => ({ hasPermission: () => false }) }));

const stored: ApiSetting[] = [
  { category: "General", key: "invoice.accountNumber", value: "50200099", isPublic: false },
  { category: "General", key: "invoice.ifscCode", value: "HDFC0001234", isPublic: false },
  { category: "General", key: "invoice.gstNumber", value: "29ABCDE1234F1Z5", isPublic: false },
  { category: "General", key: "payroll.noShowGraceMinutes", value: "15", isPublic: false },
];

const down = () => new ApiError(500, "Server is down.");
const show = (tab = "general") =>
  render(
    <MemoryRouter initialEntries={[`/admin/settings?tab=${tab}`]}>
      <AdminSettings />
    </MemoryRouter>
  );
const saveButton = () => screen.getByRole("button", { name: "Save Changes" });

beforeEach(() => {
  vi.mocked(getSettings).mockReset().mockResolvedValue(stored);
  vi.mocked(updateSettings).mockReset().mockResolvedValue(stored);
  vi.mocked(listPayoutRates).mockReset().mockResolvedValue([]);
  vi.mocked(savePayoutRate).mockReset();
  vi.mocked(listLeaveAllowances).mockReset().mockResolvedValue([]);
  vi.mocked(listIntegrations).mockReset().mockResolvedValue([]);
  vi.mocked(updateIntegration).mockReset();
});

describe("settings held in the shared form", () => {
  it("shows no fields and saves nothing while the settings are loading", async () => {
    let finish!: (value: ApiSetting[]) => void;
    vi.mocked(getSettings).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    show();

    expect(screen.getByText("Loading settings…")).toBeInTheDocument();
    expect(screen.queryByLabelText("IFSC code")).not.toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
    fireEvent.click(saveButton());
    expect(updateSettings).not.toHaveBeenCalled();

    finish(stored);
    expect(await screen.findByLabelText("IFSC code")).toHaveValue("HDFC0001234");
    expect(saveButton()).toBeEnabled();
  });

  it("offers a retry instead of a blank form when the load fails", async () => {
    vi.mocked(getSettings).mockRejectedValueOnce(down());
    show();

    expect(await screen.findByText("Couldn't load the settings")).toBeInTheDocument();
    expect(screen.queryByLabelText("Account number")).not.toBeInTheDocument();
    expect(saveButton()).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByLabelText("Account number")).toHaveValue("50200099");
    expect(updateSettings).not.toHaveBeenCalled();
  });

  it("sends only the changed settings, once", async () => {
    show();
    fireEvent.change(await screen.findByLabelText("Branch name"), { target: { value: "Pune" } });
    await userEvent.click(saveButton());

    await waitFor(() =>
      expect(updateSettings).toHaveBeenCalledExactlyOnceWith([
        { key: "invoice.branchName", value: "Pune", category: "General", isPublic: false },
      ])
    );
    await userEvent.click(await screen.findByRole("button", { name: "Saved!" }));
    expect(updateSettings).toHaveBeenCalledTimes(1);
  });

  it("can clear a stored value on purpose", async () => {
    show();
    fireEvent.change(await screen.findByLabelText("GST number"), { target: { value: "" } });
    await userEvent.click(saveButton());

    await waitFor(() =>
      expect(updateSettings).toHaveBeenCalledWith([{ key: "invoice.gstNumber", value: "", category: "General", isPublic: false }])
    );
  });

  it("keeps the edit for another try when the save fails", async () => {
    vi.mocked(updateSettings).mockRejectedValueOnce(down());
    show();
    fireEvent.change(await screen.findByLabelText("Branch name"), { target: { value: "Pune" } });
    await userEvent.click(saveButton());
    expect(await screen.findByText("Server is down.")).toBeInTheDocument();

    await userEvent.click(saveButton());
    await waitFor(() => expect(updateSettings).toHaveBeenCalledTimes(2));
    expect(screen.getByLabelText("Branch name")).toHaveValue("Pune");
  });

  it("saves the no-show grace period from its own tab", async () => {
    show("payroll");
    fireEvent.change(await screen.findByLabelText(/No-show detection grace period/), { target: { value: "25" } });
    await userEvent.click(screen.getByRole("button", { name: "Save grace period" }));

    await waitFor(() =>
      expect(updateSettings).toHaveBeenCalledExactlyOnceWith([
        { key: "payroll.noShowGraceMinutes", value: "25", category: "General", isPublic: false },
      ])
    );
  });
});

describe("tabs that save on their own", () => {
  it("won't open the rate card editor (which would prefill 0) when the cards didn't load", async () => {
    vi.mocked(listPayoutRates).mockRejectedValueOnce(down());
    show("payroll");

    expect(await screen.findByText("Couldn't load the rate cards")).toBeInTheDocument();
    expect(screen.queryByText("No rate cards configured yet")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Rate Card" })).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Add Rate Card" })).toBeEnabled());
    expect(savePayoutRate).not.toHaveBeenCalled();
  });

  it("does the same for leave allowances", async () => {
    vi.mocked(listLeaveAllowances).mockRejectedValueOnce(down());
    show("leave");

    expect(await screen.findByText("Couldn't load the leave allowances")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Allowance" })).toBeDisabled();
  });

  it("won't save classroom settings that didn't load", async () => {
    vi.mocked(listIntegrations).mockRejectedValue(down());
    show("integrations");

    expect(await screen.findByText("Couldn't load the classroom settings")).toBeInTheDocument();
    expect(screen.queryByLabelText("Domain")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save Jitsi Settings" })).toBeDisabled();
  });

  it("keeps classroom fields the form doesn't show", async () => {
    vi.mocked(listIntegrations).mockResolvedValue([
      {
        id: "i-1",
        key: "jitsi",
        name: "Jitsi Meet",
        category: "VideoConferencing",
        description: null,
        isEnabled: true,
        isSystem: true,
        config: { domain: "meet.example.com", appSecret: "••••1234", extraField: "keep-me" },
      } as never,
    ]);
    show("integrations");
    fireEvent.change(await screen.findByLabelText("Domain"), { target: { value: "new.example.com" } });
    await userEvent.click(screen.getByRole("button", { name: "Save Jitsi Settings" }));

    await waitFor(() =>
      expect(updateIntegration).toHaveBeenCalledWith(
        "i-1",
        expect.objectContaining({
          config: expect.objectContaining({ domain: "new.example.com", appSecret: "••••1234", extraField: "keep-me" }),
        })
      )
    );
  });
});

it("offers the personal text size even when the shared settings fail to load", async () => {
  vi.mocked(getSettings).mockRejectedValue(down());
  show();
  expect(await screen.findByRole("combobox", { name: "Text size" })).toBeInTheDocument();
});
