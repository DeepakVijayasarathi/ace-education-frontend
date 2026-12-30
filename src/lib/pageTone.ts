import { createContext, useContext } from "react";
import type { LucideIcon } from "lucide-react";
import type { NavItem, NavSection } from "@/lib/nav";

/** Number of `[data-tone]` colour sets defined in index.css. */
export const TONE_COUNT = 6;

/** Each menu item's colour, by its position in the menu, so neighbours always differ. */
export function tonesByPath(sections: NavSection[]): Map<string, number> {
  return new Map(sections.flatMap((s) => s.items).map((item, i) => [item.to, i % TONE_COUNT]));
}

/** The menu item a page belongs to: the longest menu path that contains the current one. */
export function activeNavItem(sections: NavSection[], pathname: string): NavItem | undefined {
  return sections
    .flatMap((s) => s.items)
    .filter((item) => pathname === item.to || pathname.startsWith(`${item.to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0];
}

/** A stable colour for a label, so the same word is the same colour on every screen.
 *  Only the part before a "·" counts: "Scheduled · 12 Jul" matches every other "Scheduled". */
export function toneForText(text: string): number {
  let hash = 0;
  for (const ch of text.split("·")[0].trim()) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return hash % TONE_COUNT;
}

/** Icon of the current menu item, shown in PageHeader's banner. */
export const PageIconContext = createContext<LucideIcon | null>(null);
export const usePageIcon = () => useContext(PageIconContext);
