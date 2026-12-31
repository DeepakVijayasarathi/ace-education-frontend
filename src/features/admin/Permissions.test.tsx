import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { listAccessRequests } from "@/api/accessRequests";
import { listPermissionModules } from "@/api/permissionModules";
import { getPermissions, setPermissions, type ApiPermission } from "@/api/permissions";
import { listRoles, updateRole } from "@/api/roles";
import { listAllUsers } from "@/api/users";
import { SUB_ADMINS } from "@/data/users";
import { ApiError } from "@/lib/api";
import AdminPermissions from "./Permissions";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiEnabled: () => true,
}));
vi.mock("@/api/users", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/users")>()),
  listAllUsers: vi.fn(),
}));
vi.mock("@/api/permissions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/permissions")>()),
  getPermissions: vi.fn(),
  setPermissions: vi.fn(),
}));
vi.mock("@/api/permissionModules", () => ({
  listPermissionModules: vi.fn(),
  createPermissionModule: vi.fn(),
  deletePermissionModule: vi.fn(),
}));
vi.mock("@/api/roles", () => ({
  listRoles: vi.fn(),
  updateRole: vi.fn(),
  createRole: vi.fn(),
  deleteRole: vi.fn(),
  applyRoleToUser: vi.fn(),
}));
vi.mock("@/api/menus", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/menus")>()),
  listMenuItems: vi.fn().mockResolvedValue([]),
}));
vi.mock("@/api/accessRequests", () => ({ listAccessRequests: vi.fn(), reviewAccessRequest: vi.fn() }));

const billing: ApiPermission = {
  module: "BillingFinance",
  canView: true,
  canCreate: false,
  canEdit: false,
  canDelete: false,
  canApprove: false,
};

const role = {
  id: "r-1",
  name: "finance",
  displayName: "Finance Officer",
  description: null,
  defaultRoute: null,
  isSystem: false,
  permissions: [billing],
};

const module = (key: string, label: string) => ({ id: key, key, label, description: null, isSystem: true, sortOrder: 0 });

function staff(id: string, fullName: string) {
  return { id, fullName, email: `${id}@example.com`, phone: null, role: "SubAdmin", status: "Active", createdAtUtc: "2026-01-01T00:00:00Z" };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

const show = () => render(<MemoryRouter><AdminPermissions /></MemoryRouter>);
const saveButton = () => screen.findByRole("button", { name: "Save Changes" });

beforeEach(() => {
  vi.mocked(listAllUsers).mockReset().mockResolvedValue([staff("u-1", "Real Person")] as never);
  vi.mocked(getPermissions).mockReset().mockResolvedValue([billing]);
  vi.mocked(setPermissions).mockReset().mockResolvedValue(undefined);
  vi.mocked(listPermissionModules)
    .mockReset()
    .mockResolvedValue([module("BillingFinance", "Billing & Finance"), module("Payouts", "Payouts")]);
  vi.mocked(listRoles).mockReset().mockResolvedValue([role]);
  vi.mocked(updateRole).mockReset().mockResolvedValue(role);
  vi.mocked(listAccessRequests).mockReset().mockResolvedValue([]);
});

describe("a relationship manager's permissions", () => {
  it("keeps Save off and shows no grants while the current ones are loading", async () => {
    const pending = deferred<ApiPermission[]>();
    vi.mocked(getPermissions).mockReturnValue(pending.promise);
    show();

    expect(await saveButton()).toBeDisabled();
    expect(screen.getByText("Loading current permissions…")).toBeInTheDocument();
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
    await userEvent.click(await saveButton());
    expect(setPermissions).not.toHaveBeenCalled();

    pending.resolve([billing]);
    await waitFor(async () => expect(await saveButton()).toBeEnabled());
    expect(screen.getByRole("checkbox", { name: "View — Billing & Finance" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "View — Payouts" })).not.toBeChecked();
  });

  it("blocks editing when the load fails, then saves only the real grants plus the edit after a retry", async () => {
    vi.mocked(getPermissions).mockRejectedValueOnce(new ApiError(500, "Server is down."));
    show();

    expect(await screen.findByText("Couldn't load Real Person's permissions")).toBeInTheDocument();
    expect(await saveButton()).toBeDisabled();
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);

    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    await userEvent.click(await screen.findByRole("checkbox", { name: "Edit — Payouts" }));
    await userEvent.click(await saveButton());

    await waitFor(() =>
      expect(setPermissions).toHaveBeenCalledExactlyOnceWith("u-1", [
        billing,
        { module: "Payouts", canView: false, canCreate: false, canEdit: true, canDelete: false, canApprove: false },
      ])
    );
  });

  it("locks a second account until its own permissions arrive", async () => {
    vi.mocked(listAllUsers).mockResolvedValue([staff("u-1", "Real Person"), staff("u-2", "Second Person")] as never);
    const second = deferred<ApiPermission[]>();
    vi.mocked(getPermissions).mockImplementation((id) => (id === "u-2" ? second.promise : Promise.resolve([billing])));
    show();
    await waitFor(async () => expect(await saveButton()).toBeEnabled());

    await userEvent.click(screen.getByRole("tab", { name: /Second Person/ }));

    expect(await saveButton()).toBeDisabled();
    second.resolve([]);
    await waitFor(async () => expect(await saveButton()).toBeEnabled());
    expect(screen.getByRole("checkbox", { name: "View — Billing & Finance" })).not.toBeChecked();
  });

  it("never builds an editable matrix without the module catalog", async () => {
    vi.mocked(listPermissionModules).mockRejectedValueOnce(new ApiError(500, "Server is down."));
    show();

    expect(await screen.findByText("Couldn't load the permission modules")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save Changes" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(async () => expect(await saveButton()).toBeEnabled());
  });

  it("reports a failed staff list as a failure, without demo staff", async () => {
    vi.mocked(listAllUsers).mockRejectedValueOnce(new ApiError(500, "Server is down."));
    show();

    expect(await screen.findByText("Couldn't load the relationship managers")).toBeInTheDocument();
    expect(screen.queryByText(/No relationship manager accounts yet/)).not.toBeInTheDocument();
    expect(screen.queryByText(SUB_ADMINS[0].name)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByRole("tab", { name: /Real Person/ })).toBeInTheDocument();
  });

  it("shows the server's reason when a save is refused and keeps the edit", async () => {
    const reason = "This account holds 'Payouts' permissions you don't have, so only an Admin can change it.";
    vi.mocked(setPermissions).mockRejectedValue(new ApiError(403, reason));
    show();

    await userEvent.click(await screen.findByRole("checkbox", { name: "Edit — Payouts" }));
    await userEvent.click(await saveButton());

    expect(await screen.findByText(reason)).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Edit — Payouts" })).toBeChecked();
  });
});

describe("role presets", () => {
  const openRoles = () => userEvent.click(screen.getByRole("tab", { name: /Role Presets/ }));

  it("offers nothing to save until the roles load, and sends the real grants afterwards", async () => {
    vi.mocked(listRoles).mockRejectedValue(new ApiError(500, "Server is down."));
    show();
    await saveButton();
    await openRoles();

    expect(await screen.findByText("Couldn't load the roles")).toBeInTheDocument();
    expect(screen.queryByText(/No roles configured yet/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save Role" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New Role" })).toBeDisabled();

    vi.mocked(listRoles).mockResolvedValue([role]);
    await userEvent.click(within(screen.getByRole("alert")).getByRole("button", { name: "Retry" }));
    await userEvent.click(await screen.findByRole("button", { name: "Save Role" }));

    await waitFor(() => expect(updateRole).toHaveBeenCalledExactlyOnceWith("r-1", expect.objectContaining({ permissions: [billing] })));
  });

  it("stays on the role being saved until the save lands", async () => {
    vi.mocked(listRoles).mockResolvedValue([role, { ...role, id: "r-2", name: "teacher", displayName: "Teacher" }]);
    const saved = deferred<typeof role>();
    vi.mocked(updateRole).mockReturnValue(saved.promise);
    show();
    await saveButton();
    await openRoles();
    await userEvent.click(await screen.findByRole("button", { name: "Save Role" }));

    expect(screen.getByRole("button", { name: "Teacher" })).toBeDisabled();
    saved.resolve(role);
    await waitFor(() => expect(screen.getByRole("button", { name: "Teacher" })).toBeEnabled());
  });

  it("shows the server's reason when saving your own role is refused", async () => {
    const reason = "You cannot edit the role assigned to your own account.";
    vi.mocked(updateRole).mockRejectedValue(new ApiError(403, reason));
    show();
    await saveButton();
    await openRoles();
    await userEvent.click(await screen.findByRole("button", { name: "Save Role" }));

    expect(await screen.findByText(reason)).toBeInTheDocument();
  });
});
