import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Users } from "lucide-react";
import { Sidebar } from "./Sidebar";

const items = (...labels: string[]) => [{ title: "Marketing", items: labels.map((label) => ({ label, to: `/${label.toLowerCase()}`, icon: Users })) }];
const view = (sections = items("Leads", "Groups")) => (
  <MemoryRouter initialEntries={["/groups"]}>
    <Sidebar sections={sections} roleLabel="Admin" roleHex="#000" mobileOpen onClose={vi.fn()} collapsed onToggleCollapse={vi.fn()} />
  </MemoryRouter>
);
const screenIs = (desktop: boolean) =>
  vi.stubGlobal("matchMedia", () => ({ matches: desktop, addEventListener: vi.fn(), removeEventListener: vi.fn() }));

describe("Sidebar", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("shows the names on a phone even when it was collapsed on a computer", () => {
    screenIs(false);
    render(view());
    expect(screen.getByText("Groups")).toBeInTheDocument();
  });

  it("shows only icons when collapsed on a computer", () => {
    screenIs(true);
    render(view());
    expect(screen.queryByText("Groups")).toBeNull();
    expect(screen.getByTitle("Groups")).toBeInTheDocument();
  });

  it("brings the current page back into view when the saved menu arrives, but not on every render", () => {
    screenIs(true);
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    const { rerender } = render(view());
    const before = scroll.mock.calls.length;
    rerender(view());
    expect(scroll).toHaveBeenCalledTimes(before);
    rerender(view(items("Leads", "Queue", "Groups")));
    expect(scroll).toHaveBeenCalledTimes(before + 1);
  });
});
