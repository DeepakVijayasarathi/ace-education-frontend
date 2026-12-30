import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { canPullToReload, setUpMobileApp } from "@/lib/appShell";

describe("pull to reload with a form open", () => {
  beforeAll(() => {
    const { open } = window;
    const { click } = HTMLAnchorElement.prototype;
    const { pushState, replaceState } = history;
    window.history.replaceState(null, "", "/login");
    (window as { AceApp?: unknown }).AceApp = { postMessage: vi.fn() };
    setUpMobileApp();
    window.open = open;
    HTMLAnchorElement.prototype.click = click;
    Object.assign(history, { pushState, replaceState });
    delete (window as { AceApp?: unknown }).AceApp;
  });
  afterEach(() => {
    document.body.innerHTML = "";
  });

  const type = (field: HTMLInputElement | HTMLTextAreaElement, value: string) => {
    field.value = value;
    field.dispatchEvent(new Event("input", { bubbles: true }));
  };

  it("never reloads the enrollment page", () => {
    expect(canPullToReload(document.body, "/parent/enrollment")).toBe(false);
    expect(canPullToReload(document.body, "/admin/enrollments")).toBe(true);
  });

  it("keeps typed input, and allows the reload again once it is cleared or gone", () => {
    document.body.innerHTML = `<form><input value="saved name"></form><textarea></textarea>`;
    const input = document.querySelector("input")!;
    expect(canPullToReload(document.body, "/parent/profile")).toBe(true);

    type(input, "new name");
    expect(canPullToReload(document.body, "/parent/profile")).toBe(false);
    type(input, "");
    expect(canPullToReload(document.body, "/parent/profile")).toBe(true);

    type(document.querySelector("textarea")!, "a note");
    expect(canPullToReload(document.body, "/parent")).toBe(false);
    document.body.innerHTML = "";
    expect(canPullToReload(document.body, "/parent")).toBe(true);
  });
});
