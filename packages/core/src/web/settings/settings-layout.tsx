import type { ReactNode } from "react";
import { NavLink } from "react-router";
import type { TextDescriptor } from "../../text/translator.ts";
import { cn } from "../cn.ts";
import { useText } from "../text/text.tsx";

export interface SettingsPageLink {
  label: TextDescriptor;
  /** The page's own URL: each page is its own address. */
  to: string;
}

export interface SettingsLayoutProps {
  /** The area's name: the page's one h1, and the name of its list of pages. */
  title: TextDescriptor;
  /** The area's pages, in the order the list shows them. */
  pages: readonly SettingsPageLink[];
  /** The open page, a `SettingsPage`. */
  children: ReactNode;
}

/**
 * An area of several settings pages, such as My account: the area's heading and its list of pages
 * beside the open page on a wide screen, above it on a narrow one, where the list keeps one line
 * and scrolls sideways. The list is links, the current one marked by weight and a fill as well as
 * colour, and announced as the current page.
 */
export function SettingsLayout({ title, pages, children }: SettingsLayoutProps) {
  const text = useText();
  const name = text(title);
  return (
    <div className="flex flex-col gap-4 md:flex-row md:gap-10">
      <div className="min-w-0 md:w-48 md:shrink-0">
        <h1 className="mb-2 text-2xl md:mb-4">{name}</h1>
        <nav aria-label={name}>
          {/* Padding keeps the focus ring inside the scrolling list, which would clip it. */}
          <ul className="-m-1 flex gap-1 overflow-x-auto p-1 md:flex-col">
            {pages.map(({ label, to }) => (
              <li key={to} className="shrink-0">
                <NavLink
                  to={to}
                  className={({ isActive }) =>
                    cn(
                      "flex min-h-11 items-center rounded-md px-3 whitespace-nowrap no-underline",
                      isActive
                        ? "bg-selected text-text-strong font-bold"
                        : "text-text-muted hover:bg-selected/50 hover:text-text",
                    )
                  }
                >
                  {text(label)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
