/**
 * Personal text size (Account > Preferences, and Settings > General), saved on this device as "trn.textSize".
 *
 * Sets data-text-size on <html>; index.css turns that into the root font size, on top of its
 * automatic fit for 12-inch and 14-inch laptops and the browser's own font size setting.
 * index.html applies the same key before first paint; keep the two in sync.
 */
import { useSyncExternalStore } from "react";

export type TextSize = "small" | "normal" | "large" | "xlarge";

export const TEXT_SIZES: { value: TextSize; label: string }[] = [
  { value: "small", label: "Small" },
  { value: "normal", label: "Normal (fits your screen)" },
  { value: "large", label: "Large" },
  { value: "xlarge", label: "Extra large" },
];

const TEXT_SIZE_KEY = "trn.textSize";
const listeners = new Set<() => void>();

function readStored(): TextSize {
  try {
    const raw = localStorage.getItem(TEXT_SIZE_KEY);
    return TEXT_SIZES.find((s) => s.value === raw)?.value ?? "normal";
  } catch {
    return "normal";
  }
}

let current: TextSize = readStored();

export function getTextSize(): TextSize {
  return current;
}

export function setTextSize(next: TextSize) {
  current = next;
  document.documentElement.dataset.textSize = next;
  try {
    localStorage.setItem(TEXT_SIZE_KEY, next);
  } catch {
    /* storage unavailable: the size still applies until the page is reloaded */
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useTextSize(): TextSize {
  return useSyncExternalStore(subscribe, getTextSize, getTextSize);
}
