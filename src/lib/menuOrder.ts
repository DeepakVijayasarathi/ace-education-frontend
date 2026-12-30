import type { NavItem, NavSection } from "@/lib/nav";

/** Every item of a grouped menu, in its default order. */
export function flattenMenu(sections: NavSection[]): NavItem[] {
  return sections.flatMap((s) => s.items);
}

/**
 * The user's own menu order (Customise menu): one plain list, the saved paths first in the
 * saved order, then anything not in it (e.g. a page granted after the order was saved) in its
 * default place. A saved path the user can no longer see is simply skipped. No saved order
 * keeps the default grouped menu.
 */
export function applyMenuOrder(sections: NavSection[], order: string[]): NavSection[] {
  if (order.length === 0) return sections;
  const items = flattenMenu(sections);
  const rank = new Map(order.map((path, i) => [path, i]));
  const listed = items.filter((i) => rank.has(i.to)).sort((a, b) => rank.get(a.to)! - rank.get(b.to)!);
  const rest = items.filter((i) => !rank.has(i.to));
  return [{ items: [...listed, ...rest] }];
}
