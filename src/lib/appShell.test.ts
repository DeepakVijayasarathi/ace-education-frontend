import { afterEach, describe, expect, it, vi } from "vitest";
import { canPullToReload, inAppPath, isWebOnlyPath, paymentsHidden, setUpMobileApp } from "@/lib/appShell";

describe("mobile app glue", () => {
  const open = window.open;
  const click = HTMLAnchorElement.prototype.click;
  const push = history.pushState;
  const replace = history.replaceState;
  afterEach(() => {
    history.pushState = push;
    history.replaceState = replace;
    vi.restoreAllMocks();
    window.open = open;
    HTMLAnchorElement.prototype.click = click;
    delete (window as { AceApp?: unknown }).AceApp;
  });

  it("tells app pages from other sites", () => {
    expect(inAppPath("/staff/live/1?x=2", "https://a.test")).toBe("/staff/live/1?x=2");
    expect(inAppPath("https://wa.me/1", "https://a.test")).toBeNull();
  });

  it("changes nothing in a normal browser", () => {
    setUpMobileApp();
    expect(window.open).toBe(open);
  });

  it("asks the app to open other sites", () => {
    const postMessage = vi.fn();
    (window as { AceApp?: unknown }).AceApp = { postMessage };
    setUpMobileApp();
    window.open("https://zoom.us/j/1", "_blank");
    expect(JSON.parse(postMessage.mock.calls[0][0])).toEqual({ type: "open", url: "https://zoom.us/j/1" });
  });

  it("hides payments only inside the app, unless the build allows them", () => {
    expect(paymentsHidden()).toBe(false);
    (window as { AceApp?: unknown }).AceApp = { postMessage: vi.fn() };
    expect(paymentsHidden()).toBe(true);
    vi.spyOn(navigator, "userAgent", "get").mockReturnValue("Mozilla AceApp AceAppPayments");
    expect(paymentsHidden()).toBe(false);
  });

  it("keeps the app off pages with prices", () => {
    for (const path of ["/", "/store", "/courses", "/blog/x"]) expect(isWebOnlyPath(path)).toBe(true);
    for (const path of ["/login", "/parent", "/privacy-policy", "/delete-account", "/storefront"]) expect(isWebOnlyPath(path)).toBe(false);
    (window as { AceApp?: unknown }).AceApp = { postMessage: vi.fn() };
    window.history.replaceState(null, "", "/login");
    setUpMobileApp();
    window.history.pushState(null, "", "/store");
    expect(window.location.pathname).toBe("/login");
  });

  it("does not reload over a form or a live class", () => {
    const input = document.createElement("input");
    expect(canPullToReload(document.body, "/parent")).toBe(true);
    expect(canPullToReload(input, "/parent")).toBe(false);
    expect(canPullToReload(document.body, "/parent/live/1")).toBe(false);
  });
});
