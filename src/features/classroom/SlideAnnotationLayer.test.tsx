import { fireEvent, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import SlideAnnotationLayer from "./SlideAnnotationLayer";
import { SlideMarksStore } from "./slideMarks";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("records the first press when a previously hidden slide becomes measurable", () => {
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    disconnect() {}
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  const onOp = vi.fn();
  const { container } = render(
    <SlideAnnotationLayer slide={0} store={new SlideMarksStore()} active
      tool="pen" color="#f00" width={4} onOp={onOp} />
  );
  const canvas = container.querySelector("canvas")!;
  // Layout is measurable on the press, before ResizeObserver has delivered the new size.
  vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue(new DOMRect(10, 20, 200, 100));
  const capture = vi.fn();
  Object.defineProperty(canvas, "setPointerCapture", { value: capture });
  fireEvent(canvas, new MouseEvent("pointerdown", { bubbles: true, clientX: 60, clientY: 70 }));
  fireEvent(canvas, new MouseEvent("pointerup", { bubbles: true, clientX: 60, clientY: 70 }));

  expect(capture).toHaveBeenCalledOnce();
  expect(onOp).toHaveBeenCalledWith(expect.objectContaining({
    kind: "slideStroke",
    stroke: expect.objectContaining({ points: [{ x: 0.25, y: 0.5 }], width: 0.02 }),
  }));
});
