import { useQuery } from "@tanstack/react-query";
import { pageOwnerOf } from "@wellkin/core";
import {
  AdministrationMenu,
  type AdministrationMenuItem,
  NeutralAvatar,
  PREFERENCES_PATH,
  Toaster,
  UserMenu,
  type UserMenuItem,
  useAdministrationActions,
  useText,
  type WebModuleFrame,
  type WebModuleNav,
} from "@wellkin/core/web";
import { House, type LucideIcon } from "lucide-react";
import { type ReactNode, useRef } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { webModules } from "../../modules.ts";
import { currentUserQuery } from "../user-query.ts";

interface RailEntry {
  to: string;
  icon: LucideIcon | WebModuleNav["icon"];
  label: string;
  /** Active only on exactly `to`, rather than anywhere under it. */
  end: boolean;
}

// Home, then each wellness module's entry in registry order.
const RAIL: readonly RailEntry[] = [
  { to: "/", icon: House, label: "core.nav.home", end: true },
  ...webModules.flatMap(({ nav }) =>
    nav ? [{ to: nav.path, icon: nav.icon, label: nav.label, end: false }] : [],
  ),
];

// Each system module's administration tools, in registry order.
const ADMINISTRATION = webModules.flatMap(({ administration = [] }) => administration);

// The user menu: each module's items in registry order, then core's Preferences.
const USER_MENU: readonly UserMenuItem[] = [
  ...webModules.flatMap(({ userMenu = [] }) => userMenu),
  { label: "core.preferences.title", path: PREFERENCES_PATH },
];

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
 * the page owner (`pageOwnerOf`): each module owns its routes, core owns home and My account.
 */
export function AppFrame() {
  const { pathname } = useLocation();
  const pageOwner = pageOwnerOf(pathname, webModules);
  return (
    <ModuleFrames pageOwner={pageOwner}>
      <Frame />
    </ModuleFrames>
  );
}

/**
 * The frame itself: a top bar, the icon rail and the
 * one scrolling content area. It owns the skip link and the header, nav and main landmarks; the
 * routed page supplies its single h1. Heights grow with text rather than clip, so the frame
 * survives 200% zoom and text-spacing overrides.
 */
function Frame() {
  const text = useText();
  const main = useRef<HTMLElement>(null);
  const navigate = useNavigate();
  // Showing the menu is cosmetic: each administration capability enforces access itself.
  const administrator = useQuery(currentUserQuery()).data?.administrator === true;
  const actions = useAdministrationActions();
  // At most one module supplies the avatar (`assertWebModules`); without it the avatar is neutral.
  const Avatar = FRAMES.find((frame) => frame.Avatar)?.Avatar;
  // An action item shows only while its module's frame offers it on this page.
  const tools = ADMINISTRATION.flatMap(({ label, path, action }): AdministrationMenuItem[] => {
    const onSelect = action === undefined ? () => void navigate(path) : actions[action];
    return onSelect ? [{ label: { key: label }, onSelect }] : [];
  });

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
          {administrator && <AdministrationMenu items={tools} />}
          <UserMenu
            avatar={Avatar ? <Avatar placement="banner" /> : <NeutralAvatar />}
            header={Avatar ? <Avatar placement="menu" /> : <NeutralAvatar decorative />}
            items={USER_MENU.map(({ label, path }) => ({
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
          className="border-border bg-surface w-24 shrink-0 overflow-y-auto border-r py-2"
        >
          <ul className="flex flex-col gap-1 px-1">
            {RAIL.map(({ to, icon: Icon, label, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex flex-col items-center gap-1 rounded-md px-1 py-2 text-center text-text hover:bg-selected/50 ${isActive ? "bg-selected/50" : ""}`
                  }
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
