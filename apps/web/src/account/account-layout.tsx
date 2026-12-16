import type { CoreCatalogue, DescriptorOf } from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import { Navigate, NavLink, Outlet } from "react-router";
import { ACCOUNT_TABS } from "./account-tabs.ts";

type CoreText = DescriptorOf<CoreCatalogue>;

/**
 * The My account shell: its tab list beside the open tab on a wide screen, above it on a narrow
 * one, where the tabs keep one line and scroll sideways. The tabs are links, each its own URL.
 * The shell owns the page's h1; a tab's heading is an h2.
 */
export function AccountLayout() {
  const text = useText();
  const title = text({ key: "core.account.title" } satisfies CoreText);
  return (
    <div className="flex flex-col gap-6 md:flex-row md:gap-8">
      <div className="border-border min-w-0 md:w-56 md:shrink-0 md:border-r md:pr-4">
        <h1 className="mb-3 text-2xl md:mb-5">{title}</h1>
        <nav aria-label={title}>
          {/* Padding keeps the focus ring inside the scrolling list, which would clip it. */}
          <ul className="flex gap-2 overflow-x-auto p-1 md:flex-col md:gap-1">
            {ACCOUNT_TABS.map(({ label, path }) => (
              <li key={path} className="shrink-0">
                <NavLink
                  to={path}
                  className={({ isActive }) =>
                    `flex min-h-11 items-center rounded-md px-4 whitespace-nowrap no-underline ${
                      isActive
                        ? "bg-selected text-text-strong font-bold"
                        : "text-text-muted hover:bg-selected/50 hover:text-text"
                    }`
                  }
                >
                  {text({ key: label })}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  );
}

/** `/account` opens the first tab available. */
export function AccountIndex() {
  // ACCOUNT_TABS always ends with core's Preferences, so it is never empty.
  const [first] = ACCOUNT_TABS;
  return first ? <Navigate to={first.path} replace /> : null;
}
