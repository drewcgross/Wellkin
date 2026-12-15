import { useQuery } from "@tanstack/react-query";
import { AdministrationMenu, useText, type WebModuleNav } from "@wellkin/core/web";
import { House, type LucideIcon, Settings } from "lucide-react";
import { useRef } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router";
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

/**
 * The fixed frame every page renders in (spec #21 "App frame"): a top bar, the icon rail and the
 * one scrolling content area. It owns the skip link and the header, nav and main landmarks; the
 * routed page supplies its single h1. Heights grow with text rather than clip, so the frame
 * survives 200% zoom and text-spacing overrides.
 */
export function AppFrame() {
  const text = useText();
  const main = useRef<HTMLElement>(null);
  const navigate = useNavigate();
  // Showing the menu is cosmetic: each administration capability enforces access itself.
  const administrator = useQuery(currentUserQuery()).data?.administrator === true;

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
            <AdministrationMenu
              items={ADMINISTRATION.map(({ label, path }) => ({
                label: { key: label },
                onSelect: () => navigate(path),
              }))}
            />
          )}
          <NavLink
            to="/settings"
            aria-label={text({ key: "core.nav.settings" })}
            className={({ isActive }) =>
              `inline-flex size-11 items-center justify-center rounded-md text-text hover:bg-selected/50 ${isActive ? "bg-selected/50" : ""}`
            }
          >
            <Settings aria-hidden size={24} />
          </NavLink>
        </div>
      </header>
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
        {/* In the tab order, so keyboard users can scroll a page with nothing focusable in it
            (such as a read-only overview); the skip link lands here too. */}
        <main id="main" ref={main} tabIndex={0} className="min-w-0 flex-1 overflow-y-auto">
          <div className="max-w-360 p-4 sm:p-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
