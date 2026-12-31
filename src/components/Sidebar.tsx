import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ArrowUpDown, ChevronsLeft, ChevronsRight, X } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useI18n } from "@/i18n";
import type { NavSection } from "@/lib/nav";
import { tonesByPath } from "@/lib/pageTone";
import { cn } from "@/lib/utils";

interface SidebarProps {
  sections: NavSection[];
  roleLabel: string;
  roleHex: string;
  mobileOpen: boolean;
  onClose: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  /** Opens "Customise menu" (reorder the items); omitted where it isn't offered. */
  onCustomise?: () => void;
}

/** True where the sidebar is always on screen (Tailwind's lg) rather than a drawer. */
function useDesktop() {
  const [desktop, setDesktop] = useState(() => window.matchMedia?.("(min-width: 1024px)").matches ?? true);
  useEffect(() => {
    const query = window.matchMedia?.("(min-width: 1024px)");
    if (!query) return;
    const update = () => setDesktop(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return desktop;
}

export function Sidebar({ sections, roleLabel, roleHex, mobileOpen, onClose, collapsed: collapsedOnDesktop, onToggleCollapse, onCustomise }: SidebarProps) {
  // The drawer has room for the names and no button to bring them back, so it is never icons only.
  const collapsed = useDesktop() && collapsedOnDesktop;
  const { t, tl } = useI18n();
  const tones = tonesByPath(sections);
  const closeRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const asideRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();

  // The nav scrolls its own items (overflow-y-auto) independently of the page body, so a
  // deep link straight to an item far down the list (e.g. Activity Bank) left the active
  // row's highlight half clipped by the container's own bottom edge instead of scrolled
  // into view, overlapping the "Customise menu"/"Collapse" footer below it.
  // Again when the items change: the saved menu arrives after the first render and moves every row.
  const paths = sections.flatMap((s) => s.items.map((i) => i.to)).join();
  useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView?.({ block: "nearest" });
  }, [pathname, paths, collapsed]);
  // onClose is an inline arrow from AppShell (new identity every render), so it's read
  // through a ref — keeping it in the effect's deps would re-run the effect on every
  // render and keep yanking focus back to the close button while the drawer is open.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // The mobile drawer is a modal overlay, but it's a plain <aside> rather than a Radix
  // Dialog, so it had none of the modal behaviour: Escape did nothing, and focus stayed
  // on the hamburger behind the overlay — tabbing walked the covered page underneath and
  // never reached a single nav link. Handle it here instead of converting the whole
  // sidebar to a Dialog, which would also change the always-on desktop rail.
  useEffect(() => {
    if (!mobileOpen) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
      if (event.key !== "Tab" || !asideRef.current) return;
      // Keep Tab inside the open drawer instead of walking the covered page behind it.
      const stops = [...asideRef.current.querySelectorAll<HTMLElement>("a[href], button")].filter((el) => el.offsetParent !== null);
      const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
      if (document.activeElement !== edge) return;
      event.preventDefault();
      (event.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (opener?.isConnected) opener.focus();
    };
  }, [mobileOpen]);

  return (
    <>
      {mobileOpen && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={onClose} />}
      <aside
        ref={asideRef}
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-sidebar text-sidebar-foreground duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0",
          // invisible: a closed drawer must not keep its links in the keyboard's tab order.
          // Opening must not animate visibility, or the close button can't take focus yet.
          mobileOpen ? "translate-x-0 transition-[transform,width]" : "-translate-x-full transition-all max-lg:invisible max-lg:rtl:translate-x-full",
          "rtl:left-auto rtl:right-0",
          collapsed ? "lg:w-[76px]" : "lg:w-72"
        )}
      >
        <div className={cn("flex items-center px-5 py-5", collapsed ? "justify-center" : "justify-between")}>
          <Logo variant="light" showWordmark={!collapsed} />
          <button
            ref={closeRef}
            onClick={onClose}
            aria-label={t("common.closeMenu")}
            className="-mr-2 rounded-md p-2 text-sidebar-foreground/70 hover:bg-sidebar-foreground/10 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!collapsed && (
          <div className="portal-chip mx-4 mb-1 flex items-center gap-2 rounded-lg border border-sidebar-border bg-sidebar-foreground/5 px-3 py-2">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: roleHex }} />
            <span className="truncate text-xs font-semibold text-sidebar-foreground/80">{tl(roleLabel)}</span>
          </div>
        )}

        <nav ref={navRef} className="mt-3 min-h-0 flex-1 overflow-y-auto px-3 pb-6">
          {sections.map((section, idx) => (
              <div key={idx} className="mb-4">
                {section.title && !collapsed && (
                  <p className="mb-1.5 px-3 text-[11px] font-bold uppercase tracking-wider text-sidebar-foreground/60">{tl(section.title)}</p>
                )}
                <div className={cn("flex flex-col gap-0.5", collapsed && "items-center")}>
                  {section.items.map((item) => {
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        onClick={onClose}
                        title={collapsed ? (item.badge ? `${tl(item.label)} (${item.badge})` : tl(item.label)) : undefined}
                        className={({ isActive }) =>
                          cn(
                            "group relative flex items-center rounded-lg text-sm font-medium transition-colors",
                            collapsed ? "h-11 w-11 shrink-0 justify-center" : "justify-between gap-2.5 px-3 py-2",
                            isActive
                              ? // text-primary-foreground is a fixed white app-wide (see AppShell's
                                // accentStyle) — a product call for brand consistency, made knowing
                                // it fails WCAG AA's 4.5:1 text-contrast minimum against a few
                                // lighter role hexes (teacher's orange ~2.5:1, parent's green
                                // ~3.2:1, subadmin/coordinator's teal similar).
                                "bg-sidebar-accent text-brand-primaryDark shadow-soft"
                              : "text-sidebar-foreground/70 hover:bg-sidebar-foreground/10 hover:text-sidebar-foreground"
                          )
                        }
                        style={({ isActive }) => (isActive ? { backgroundColor: roleHex } : undefined)}
                      >
                        {({ isActive }) => (
                          <>
                            <span className={cn("flex min-w-0 items-center gap-2.5", collapsed && "justify-center")}>
                              <span
                                data-tone={tones.get(item.to)}
                                className={cn(
                                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors",
                                  // Active rows already sit on a solid role-colored background — a second,
                                  // differently-tinted icon chip on top of that would clash, so the icon
                                  // just inherits the row's own white text color there instead (see the
                                  // isActive branch above).
                                  !isActive && "tone-solid"
                                )}
                              >
                                <item.icon className="h-4 w-4 shrink-0" />
                              </span>
                              {!collapsed && <span className="min-w-0 flex-1 truncate">{tl(item.label)}</span>}
                            </span>
                            {item.badge && !collapsed && (
                              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-sidebar-foreground/15 px-1 text-[10px] font-bold">
                                {item.badge}
                              </span>
                            )}
                            {item.badge && collapsed && (
                              <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-brand-pink" />
                            )}
                          </>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            ))}
        </nav>

        {/* The line shows that rows cut off here scroll on underneath. */}
        <div className="mb-1 shrink-0 border-t border-sidebar-border" />
        {onCustomise && (
          <button
            onClick={() => {
              onClose();
              onCustomise();
            }}
            title={t("common.customiseMenu")}
            aria-label={t("common.customiseMenu")}
            className={cn(
              "mb-1 flex items-center gap-2 rounded-lg text-xs font-semibold text-sidebar-foreground/60 transition-colors hover:bg-sidebar-foreground/5 hover:text-sidebar-foreground",
              collapsed ? "mx-auto h-11 w-11 justify-center" : "mx-3 justify-start px-3 py-2"
            )}
          >
            <ArrowUpDown className="h-4 w-4 shrink-0" />
            {!collapsed && t("common.customiseMenu")}
          </button>
        )}

        <button
          onClick={onToggleCollapse}
          title={collapsed ? t("common.expandSidebar") : t("common.collapseSidebar")}
          aria-label={collapsed ? t("common.expandSidebar") : t("common.collapseSidebar")}
          className={cn(
            "mb-3 hidden items-center gap-2 rounded-lg text-xs font-semibold text-sidebar-foreground/60 transition-colors hover:bg-sidebar-foreground/5 hover:text-sidebar-foreground lg:flex",
            collapsed ? "mx-auto h-11 w-11 justify-center" : "mx-3 justify-start px-3 py-2"
          )}
        >
          {collapsed ? <ChevronsRight className="h-4 w-4 shrink-0" /> : <ChevronsLeft className="h-4 w-4 shrink-0" />}
          {!collapsed && t("common.collapse")}
        </button>
      </aside>
    </>
  );
}
