import { describe, expect, it } from "vitest";
import { zoomAppLink } from "./zoomAppLink";

describe("zoomAppLink", () => {
  it("builds a host start link and a join link for the app", () => {
    expect(zoomAppLink("https://us05web.zoom.us/s/123?zak=abc", false)).toBe("zoommtg://us05web.zoom.us/start?confno=123&zak=abc");
    expect(zoomAppLink("https://us05web.zoom.us/j/123?pwd=xy", true)).toBe("zoomus://us05web.zoom.us/join?confno=123&pwd=xy");
  });

  it("returns null for a link it doesn't understand", () => {
    expect(zoomAppLink("https://zoom.us/my/room", false)).toBeNull();
    expect(zoomAppLink("https://notzoom.us/j/123", false)).toBeNull();
  });
});
