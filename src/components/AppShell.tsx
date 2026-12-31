import { useEffect, useLayoutEffect, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { Sidebar } from "@/components/Sidebar";
import { Topbar } from "@/components/Topbar";
import { useI18n } from "@/i18n";
import { FloatingNotes } from "@/components/FloatingNotes";
import { DoubtChatbot } from "@/components/DoubtChatbot";
import { ParentFeedbackPrompt } from "@/components/ParentFeedbackPrompt";
import { PageTransition } from "@/components/PageTransition";
import { NoAccess } from "@/components/NoAccess";
import { canOpenPage, NAV_BY_ROLE, type NavSection } from "@/lib/nav";
import { activeNavItem, PageIconContext, tonesByPath } from "@/lib/pageTone";
import { ROLE_META } from "@/lib/roles";
import { useSession } from "@/state/session";
import { apiEnabled } from "@/lib/api";
import { getMyMenu, getMyMenuOrder, saveMyMenuOrder, toNavSections } from "@/api/menus";
import { applyMenuOrder, flattenMenu } from "@/lib/menuOrder";
import { CustomiseMenuDialog } from "@/components/CustomiseMenuDialog";
import { useToast } from "@/hooks/use-toast";
import { userMessage } from "@/lib/api";
import { getViewAs } from "@/lib/authStorage";
import { listSuspensions } from "@/api/billing";
import { getParentDashboard, type ApiParentDashboard } from "@/api/parentPortal";
import { useApiData } from "@/api/hooks";
import { AccountSuspendedScreen } from "@/components/AccountSuspendedScreen";
import { TimezoneMismatchBanner } from "@/components/TimezoneMismatchBanner";
import type { Role, ShellRole } from "@/types";

interface AppShellProps {
  role: ShellRole;
  children: ReactNode;
}

const COLLAPSE_KEY = "trn.sidebarCollapsed";

/** ACE blue of the .app-skin theme in index.css, for the active menu row. */
const SKIN_ACCENT = "#FFD24A";

// Coordinator/Admission/Management/IT Admin aren't separate backend roles — they're
// display portals a Sub Admin's assigned preset (RoleDefinition.DefaultRoute) routes to.
// The account's real, login-issued role is always "subadmin". See the role-sync effect below.
const SUBADMIN_PRESET_PORTALS: Role[] = ["coordinator", "admission", "management", "itadmin", "executive"];

export function AppShell({ role, children }: AppShellProps) {
  const { role: sessionRole, setRole, permissions, hasPermission, activeChildId } = useSession();
  const { t } = useI18n();
  const { pathname } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem(COLLAPSE_KEY) === "1";
  });
  // "parent" is a shell/nav preset, not a login role — same account as "student" underneath.
  const accountRole: Role = role === "parent" ? "student" : role;
  const meta = ROLE_META[accountRole];

  // On <body> rather than a wrapper, so dialogs and menus that portal there are themed too.
  useLayoutEffect(() => {
    document.body.classList.add("app-skin");
    return () => document.body.classList.remove("app-skin");
  }, []);

  // DB-maintained, role-permission-filtered sidebar: /api/menus/mine returns the
  // signed-in user's portal items minus any their assigned role can't view. The
  // static NAV_BY_ROLE stays as the demo-mode / loading / error fallback.
  //
  // MenuItem rows are static (no live count column), so a nav badge like Fee
  // Suspension's "accounts needing attention" number — a static "2" in the demo
  // mock — has to be patched on after the fact. Fetched alongside the menu itself
  // (not a separate effect keyed off apiSections) so patching it can never retrigger
  // its own effect and loop.
  const [apiSections, setApiSections] = useState<NavSection[] | null>(null);

  function fetchMenu(onCancelled: () => boolean) {
    return Promise.all([getMyMenu(), role === "admin" ? listSuspensions("Active") : Promise.resolve(null)])
      .then(([items, activeSuspensions]) => {
        if (onCancelled() || items.length === 0) return;
        const sections = toNavSections(items);
        if (activeSuspensions && activeSuspensions.length > 0) {
          for (const section of sections) {
            for (const item of section.items) {
              if (item.to === "/admin/fee-suspension") item.badge = String(activeSuspensions.length);
            }
          }
        }
        setApiSections(sections);
      })
      .catch(() => {
        /* keep static nav (or, on a later re-fetch, whatever loaded last) */
      });
  }

  useEffect(() => {
    setApiSections(null);
    if (!apiEnabled()) return;
    let cancelled = false;
    void fetchMenu(() => cancelled);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  // Re-fetches whenever the session's permission claims change (SessionProvider refreshes
  // these — and the token they're read from server-side — every few minutes and right after
  // login/reload) so a just-approved access request's new menu items show up without the
  // user having to log out and back in. Deliberately doesn't reset apiSections to null first
  // like the role-keyed effect above — this fires often on an unchanged grant, and resetting
  // would flash the static fallback nav on every poll instead of only actually-changed ones.
  useEffect(() => {
    if (!apiEnabled()) return;
    let cancelled = false;
    void fetchMenu(() => cancelled);
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permissions]);

  useEffect(() => {
    // The Student View reuses AppShell purely for its themed "preview" shell —
    // there is no separate Student login, the signed-in account is always a
    // Parent. Syncing role here would overwrite the real session role and break
    // anything gated on it (e.g. the parent's-children fetch in SessionProvider).
    //
    // Same reasoning for the three Sub Admin preset portals: Login already wrote the
    // correct, real "subadmin" role from the backend before ever navigating here, and
    // RequireAuth separately admits a subadmin into e.g. /coordinator via homePath's
    // portal, not session.role. Overwriting it to "coordinator"/"admission"/"management"
    // here used to permanently strand these accounts — their own genuinely subadmin-
    // scoped screens (My Permissions, Integrations, Audit Log) gate on role="subadmin"
    // and nothing ever wrote that value back for the rest of the session.
    if (role === "student" || role === "parent" || SUBADMIN_PRESET_PORTALS.includes(role)) return;
    setRole(role);
  }, [role, setRole]);

  useEffect(() => {
    localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
  }, [collapsed]);

  // The user's own menu order (Customise menu, client request: daily pages on top). Staff only --
  // a parent's menu is short, and a "View as parent" tab is read-only anyway.
  const { toast } = useToast();
  const canCustomiseMenu = role !== "parent" && role !== "student" && !getViewAs();
  const [menuOrder, setMenuOrder] = useState<string[]>([]);
  const [customiseOpen, setCustomiseOpen] = useState(false);
  useEffect(() => {
    setMenuOrder([]);
    if (!apiEnabled() || !canCustomiseMenu) return;
    let cancelled = false;
    getMyMenuOrder()
      .then((order) => !cancelled && setMenuOrder(order))
      .catch(() => {
        /* default menu */
      });
    return () => {
      cancelled = true;
    };
  }, [role, canCustomiseMenu]);
  const canOpen = (path: string) => canOpenPage(path, sessionRole, (module) => hasPermission(module, "View"));
  // Until the saved menu arrives, the built-in one must not offer pages this account can't open.
  const fallbackSections = NAV_BY_ROLE[role]
    .map((section) => ({ ...section, items: section.items.filter((item) => canOpen(item.to)) }))
    .filter((section) => section.items.length > 0);
  const shownSections = applyMenuOrder(apiSections ?? fallbackSections, menuOrder);
  const activeItem = activeNavItem(shownSections, pathname);
  const pageTone = (activeItem && tonesByPath(shownSections).get(activeItem.to)) ?? 0;

  async function handleSaveMenuOrder(paths: string[]) {
    try {
      setMenuOrder(apiEnabled() ? await saveMyMenuOrder(paths) : paths);
      toast({ variant: "success", title: paths.length === 0 ? "Menu reset to default" : "Menu order saved" });
    } catch (err) {
      toast({ variant: "error", title: "Couldn't save the menu order", description: userMessage(err, "Please try again.") });
      throw err;
    }
  }

  // Fee suspension is scoped per child (FeeSuspension.ChildId), not the whole account — a
  // sibling with fees current keeps full access even while another child on the same account
  // is suspended. Blocks the ENTIRE shell only in the two cases where nothing on it would be
  // reachable anyway: role="student" (the "preview my child's view" reuse of this shell,
  // always scoped to exactly one child — activeChildId) when THAT child specifically is
  // suspended, or role="parent" when EVERY child on the account is suspended
  // (allChildrenSuspended) — a parent with even one unaffected child instead sees the normal
  // dashboard with that child's restriction shown per-card (ParentDashboard.tsx), not a
  // blanket lockout of siblings who have nothing to do with the unpaid invoice. Skipped for
  // every other role — the flags would just be meaningless for a non-Parent account.
  const isParentAccount = role === "parent" || role === "student";
  const { data: dashboard, reload: recheckSuspension } = useApiData<ApiParentDashboard | null>(
    () => (isParentAccount ? getParentDashboard() : Promise.resolve(null)),
    null
  );
  const blockedChild = role === "student" ? dashboard?.children.find((c) => c.childId === activeChildId) : undefined;
  const shellBlocked = role === "student" ? !!blockedChild?.isSuspended : role === "parent" ? !!dashboard?.allChildrenSuspended : false;


  if (apiEnabled() && isParentAccount && shellBlocked) {
    return <AccountSuspendedScreen childId={blockedChild?.childId} onRecheck={recheckSuspension} />;
  }

  return (
    <div className="flex min-h-dvh bg-background">
      {/* Visually hidden until focused — first tab stop on every page, so a keyboard user
          doesn't have to tab through the entire sidebar (10-20+ links) on every navigation
          just to reach the page content. */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
      >
        {t("common.skipToContent")}
      </a>
      <Sidebar
        sections={shownSections}
        onCustomise={canCustomiseMenu ? () => setCustomiseOpen(true) : undefined}
        roleLabel={meta.label}
        roleHex={SKIN_ACCENT}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
      />
      {canCustomiseMenu && (
        <CustomiseMenuDialog
          open={customiseOpen}
          onOpenChange={setCustomiseOpen}
          items={flattenMenu(shownSections)}
          customised={menuOrder.length > 0}
          onSave={handleSaveMenuOrder}
        />
      )}
      <div className="flex min-h-dvh min-w-0 flex-1 flex-col">
        <Topbar onMenuClick={() => setMobileOpen(true)} title={meta.label} />
        {/* tabIndex={-1}: without it the browser scrolls the skip link's target into view
            but doesn't move keyboard focus there (falls back to <body>) — confirmed by
            actually pressing Tab then Enter on the skip link and checking
            document.activeElement. -1 keeps it out of the normal tab order (only reachable
            via the skip link itself) while still being a valid focus target. */}
        <main
          id="main-content"
          tabIndex={-1}
          data-tone={pageTone}
          className="app-content-glow min-w-0 flex-1 overflow-x-hidden px-4 pt-6 sm:px-6 lg:px-8 focus:outline-none"
        >
          <TimezoneMismatchBanner />
          <PageIconContext.Provider value={activeItem?.icon ?? null}>
            <PageTransition>
              {canOpen(pathname) ? (
                children
              ) : (
                <NoAccess
                  home={meta.homePath}
                  permissionsPath={canOpen(`${meta.homePath}/permissions`) ? `${meta.homePath}/permissions` : undefined}
                />
              )}
            </PageTransition>
          </PageIconContext.Provider>
          {/* FloatingNotes/DoubtChatbot anchor. `position: fixed` (the previous approach) pins
              a button to the viewport corner regardless of how much real content the page has,
              so on a short page the button's fixed screen footprint lands right on top of
              whatever content happens to end there (confirmed live: DataTable pagination,
              KPI text, form buttons) — no amount of trailing padding on <main> fixes this,
              since padding only reserves space *after* content, and the overlap happens at
              scrollY=0 before any of that padding is ever scrolled into view. `position:
              sticky` instead keeps the anchor in normal document flow: on a short page it
              renders at its natural in-flow position right after the real content, and only
              sticks to the bottom-right corner once the page is tall enough to scroll past
              that natural position — i.e. exactly the old `fixed` behavior, but only once
              scrolling actually makes room for it.
              This anchor box needs real height, not zero: its two children are absolutely
              positioned with `bottom-Npx` (measured from THIS box's own bottom edge), so a
              zero-height anchor sitting right after content would pull the buttons back UP
              into that content by their own offset+height — reproducing the exact overlap
              this change is meant to remove (confirmed live: on /admin/leads the button
              landed squarely on the pagination footer with `h-0`). Giving the anchor real
              height — tall enough for DoubtChatbot, the one stacked furthest up (bottom-[140px]
              + 48px tall = 188px on mobile, bottom-[84px] + 48px = 132px from sm: up) — makes
              it occupy its own block of space right after content instead, so both buttons
              render inside that reserved space, never over what precedes it. `-mr-*` cancels
              this <main>'s own right padding so the anchor's right edge lines up with the
              viewport's right edge, matching the `right-4`/`right-6` offsets
              FloatingNotes/DoubtChatbot already use (unchanged) — otherwise they'd sit an
              extra 16-32px further left than before. */}
          <div className="pointer-events-none sticky bottom-0 -mr-4 h-[188px] overflow-visible sm:-mr-6 sm:h-[132px] lg:-mr-8">
            <FloatingNotes role={accountRole} />
            <DoubtChatbot role={accountRole} />
          </div>
        </main>
      </div>
      {role === "parent" && <ParentFeedbackPrompt />}
    </div>
  );
}
