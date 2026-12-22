import { useQuery } from "@tanstack/react-query";
import { pageOwnerOf } from "@wellkin/core";
import {
  AdministrationMenu,
  type AdministrationMenuItem,
  FocusedTaskProvider,
  LeaveGuards,
  NeutralAvatar,
  Toaster,
  UserMenu,
  useAdministrationActions,
  useFocusedTaskOpen,
  useModuleAvailabilities,
  useText,
  type WebModuleFrame,
  type WebModuleNav,
} from "@wellkin/core/web";
import { House, type LucideIcon } from "lucide-react";
import { type ReactNode, useRef } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { webModules } from "../../modules.ts";
import { useUserMenu } from "../account/account-tabs.ts";
import { administrationItemsOf } from "./administration-items.ts";
import { currentUserQuery } from "../user-query.ts";

interface RailEntry {
  to: string;
  icon: LucideIcon | WebModuleNav["icon"];
  label: string;
  /** Active only on exactly `to`, rather than anywhere under it. */
  end: boolean;
}

/**
 * A rail entry's look: highlighted when current; muted while a focused task shows. The current
 * entry stays at full strength even then, as muted text on its highlight fails contrast.
 */
function railEntryClass(current: boolean, receded: boolean): string {
  return `flex flex-col items-center gap-1 rounded-md px-1 py-2 text-center hover:bg-selected/50 ${railEntryLook(current, receded)}`;
}

function railEntryLook(current: boolean, receded: boolean): string {
  if (current) return "bg-selected/50 text-text";
  if (receded) return "text-text-muted hover:text-text";
  return "text-text";
}

// Home, then each wellness module's entry in registry order.
const RAIL: readonly RailEntry[] = [
  { to: "/", icon: House, label: "core.nav.home", end: true },
  ...webModules.flatMap(({ nav }) =>
    nav ? [{ to: nav.path, icon: nav.icon, label: nav.label, end: false }] : [],
  ),
];

// The modules that say for themselves whether they answer, for their Administration item.
const REPORTING = webModules.flatMap(({ id, ReportsAvailability }) =>
  ReportsAvailability ? [{ id, ReportsAvailability }] : [],
);

// What system modules add around every page (content preview, the page editor dock), in registry
// order.
const FRAMES: readonly (WebModuleFrame & { id: string })[] = webModules.flatMap(({ id, frame }) =>
  frame ? [{ id, ...frame }] : [],
);

/**
 * Wraps `children` in each system module's frame provider, the earliest registered outermost,
 * telling each whose page is showing.
 */
function ModuleFrames({ pageOwner, children }: { pageOwner: string; children: ReactNode }) {
  return FRAMES.reduceRight<ReactNode>(
    (inner, { Provider }) => <Provider pageOwner={pageOwner}>{inner}</Provider>,
    children,
  );
}

/**
 * The fixed frame every page renders in, inside what system modules add around it, which follow
 * the page owner (`pageOwnerOf`): each module owns its routes, core owns home and My account. The
 * guards against losing unsaved work, a page's and the page editor's, share one router blocker.
 */
export function AppFrame() {
  const { pathname } = useLocation();
  const pageOwner = pageOwnerOf(pathname, webModules);
  return (
    <LeaveGuards>
      <ModuleFrames pageOwner={pageOwner}>
        <FocusedTaskProvider>
          <Frame />
        </FocusedTaskProvider>
      </ModuleFrames>
    </LeaveGuards>
  );
}

/**
 * Asks each module that reports its availability whether it answers, the earliest registered
 * outermost, so the Administration menu can leave out a dark module's item.
 */
function ReportsAvailabilities({ children }: { children: ReactNode }) {
  return REPORTING.reduceRight<ReactNode>(
    (inner, { id, ReportsAvailability }) => (
      <ReportsAvailability key={id}>{inner}</ReportsAvailability>
    ),
    children,
  );
}

/**
 * The Administration menu: each module's tools, less a dark module's. An action item shows only
 * while its module's frame offers it on this page.
 */
function AdministrationTools() {
  const navigate = useNavigate();
  const actions = useAdministrationActions();
  const items = administrationItemsOf(webModules, useModuleAvailabilities());
  const tools = items.flatMap(({ label, path, action }): AdministrationMenuItem[] => {
    const onSelect = action === undefined ? () => void navigate(path) : actions[action];
    return onSelect ? [{ label: { key: label }, onSelect }] : [];
  });
  return <AdministrationMenu items={tools} />;
}

/**
 * The frame itself: a top bar, the icon rail and the
 * one scrolling content area. It owns the skip link and the header, nav and main landmarks; the
 * routed page supplies its single h1. Heights grow with text rather than clip, so the frame
 * survives 200% zoom and text-spacing overrides. While a focused task shows, the rail gives a
 * narrow screen its width, and recedes on a wide one (`railEntryClass`); the task's way back and
 * Cancel lead out of it.
 */
function Frame() {
  const text = useText();
  const main = useRef<HTMLElement>(null);
  const navigate = useNavigate();
  // Showing the menu is cosmetic: each administration capability enforces access itself.
  const administrator = useQuery(currentUserQuery()).data?.administrator === true;
  const userMenu = useUserMenu();
  const focusedTaskOpen = useFocusedTaskOpen();
  // At most one module supplies the avatar (`assertWebModules`); without it the avatar is neutral.
  const Avatar = FRAMES.find((frame) => frame.Avatar)?.Avatar;
  return (
    <div className="flex h-dvh flex-col">
      {/* Focuses main directly rather than via #main, so it works under any router history. */}
      <a
        href="#main"
        className="bg-surface sr-only rounded-md px-4 py-2 focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50"
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
      >
        {text({ key: "core.frame.skipToMain" })}
      </a>
      <header className="border-border bg-surface flex min-h-16 shrink-0 items-center justify-between border-b px-6">
        <Link
          to="/"
          className="font-heading text-primary rounded-md text-xl font-bold no-underline"
        >
          {text({ key: "core.frame.wordmark" })}
        </Link>
        <div className="flex items-center gap-2">
          {administrator && (
            <ReportsAvailabilities>
              <AdministrationTools />
            </ReportsAvailabilities>
          )}
          <UserMenu
            avatar={Avatar ? <Avatar placement="banner" /> : <NeutralAvatar />}
            header={Avatar ? <Avatar placement="menu" /> : <NeutralAvatar decorative />}
            items={userMenu.map(({ label, path }) => ({
              label: { key: label },
              onSelect: () => void navigate(path),
            }))}
          />
        </div>
      </header>
      {FRAMES.map(({ id, Banner }) => (Banner ? <Banner key={id} /> : null))}
      <div className="flex min-h-0 flex-1">
        <nav
          aria-label={text({ key: "core.frame.navigation" })}
          className={`border-border bg-surface w-24 shrink-0 overflow-y-auto border-r py-2 ${focusedTaskOpen ? "hidden sm:block" : ""}`}
        >
          <ul className="flex flex-col gap-1 px-1">
            {RAIL.map(({ to, icon: Icon, label, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) => railEntryClass(isActive, focusedTaskOpen)}
                >
                  {({ isActive }) => (
                    <>
                      <Icon aria-hidden size={24} />
                      <span className={`text-xs wrap-break-word ${isActive ? "font-bold" : ""}`}>
                        {text({ key: label })}
                      </span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <main id="main" ref={main} tabIndex={-1} className="min-w-0 flex-1 overflow-y-auto">
          <div className="max-w-360 p-4 sm:p-8">
            <Outlet />
          </div>
        </main>
        {FRAMES.map(({ id, Dock }) => (Dock ? <Dock key={id} /> : null))}
      </div>
      {/* Inside the module frames, so a toast reads in a preview's or the page editor's wording. */}
      <Toaster />
    </div>
  );
}
