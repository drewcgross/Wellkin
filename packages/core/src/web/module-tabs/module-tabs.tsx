import { Link, useLocation } from "react-router";
import type { TextDescriptor } from "../../text/translator.ts";
import { cn } from "../cn.ts";
import { useText } from "../text/text.tsx";

export interface ModuleTab {
  /** Where the tab leads. The tab is current there and anywhere below it. */
  to: string;
  label: TextDescriptor;
  /** Current only on exactly `to`, such as a module's Overview at its own path. */
  end?: boolean | undefined;
  /** Other routes the tab stands for; it is current on these and anywhere below them too. */
  also?: readonly string[] | undefined;
}

export interface ModuleTabsProps {
  /** Names the tab bar for assistive technology, usually the module's name. */
  label: TextDescriptor;
  tabs: readonly ModuleTab[];
}

const isUnder = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

const isCurrent = (path: string, { to, end, also = [] }: ModuleTab) =>
  end ? path === to : [to, ...also].some((prefix) => isUnder(path, prefix));

/**
 * A module's own navigation between its pages, set apart from the app's rail. The tabs are links
 * (each opens a route), so Tab and Enter operate them. The current tab is announced as the current
 * page and marked by weight and a bar as well as colour. On a narrow screen the tabs keep one line
 * and scroll sideways.
 */
export function ModuleTabs({ label, tabs }: ModuleTabsProps) {
  const text = useText();
  const { pathname } = useLocation();
  const current = tabs.findIndex((tab) => isCurrent(pathname, tab));

  return (
    <nav aria-label={text(label)} className="border-border min-w-0 border-b">
      {/* Padding keeps the focus ring inside the scrolling list, which would clip it. */}
      <ul className="flex overflow-x-auto px-1 pt-1">
        {tabs.map((tab, index) => {
          const active = index === current;
          return (
            <li key={tab.to} className="shrink-0">
              <Link
                to={tab.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center border-b-4 px-4 whitespace-nowrap no-underline",
                  active
                    ? "border-primary text-text-strong font-bold"
                    : "text-text-muted hover:text-text border-transparent",
                )}
              >
                {text(tab.label)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
