import { describe, expect, it, vi } from "vitest";
import { touchesInk, type Stroke } from "./drawing";
import { SlideMarksStore } from "./slideMarks";

const pen: Stroke = {
  id: "pen",
  tool: "pen",
  color: "red",
  width: 4,
  points: [{ x: 0, y: 0 }, { x: 100, y: 0 }],
};

describe("whiteboard stroke eraser", () => {
  it("hits a stroke along the eraser sweep even when both pointer samples miss", () => {
    expect(touchesInk(pen, { x: 50, y: -50 }, { x: 50, y: 50 }, 12)).toBe(true);
  });

  it("can erase a dot while keeping nearby shapes and out-of-range strokes", () => {
    const point = { x: 12, y: 0 };
    expect(touchesInk({ ...pen, points: [pen.points[0]] }, point, point, 12)).toBe(true);
    expect(touchesInk({ ...pen, tool: "rectangle" }, point, point, 12)).toBe(false);
    const far = { x: 50, y: 16 };
    expect(touchesInk(pen, far, far, 12)).toBe(false);
  });
});

describe("disappearing slide ink", () => {
  it("removes only the expiring stroke and drops expired marks on replay", () => {
    vi.useFakeTimers();
    try {
      const store = new SlideMarksStore();
      const temporary = { ...pen, id: "temp", tool: "disappearingPen" as const };
      const expiresAt = Date.now() + 2500;
      store.apply({ kind: "slideStroke", slide: 0, stroke: pen });
      store.apply({ kind: "slideStroke", slide: 0, stroke: temporary });
      const expire = { kind: "slideExpire" as const, slide: 0, strokeId: temporary.id, expiresAt };
      store.apply(expire);
      expect(store.get(0)).toEqual([pen, temporary]);
      store.apply({ kind: "slideStrokeAppend", slide: 0, strokeId: temporary.id, points: [{ x: 125, y: 0 }] });
      vi.advanceTimersByTime(2500);
      expect(store.get(0)).toEqual([pen]);
      store.apply({ kind: "slideStroke", slide: 0, stroke: temporary });
      store.apply(expire);
      expect(store.get(0)).toEqual([pen]);
    } finally {
      vi.useRealTimers();
    }
  });
});
