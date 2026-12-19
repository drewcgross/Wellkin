import { useId } from "react";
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
  /**
   * How many items the tab holds, shown beside the link rather than in it, so the label stays
   * fixed text; the link is described by it. None while the count isn't known: a tab never shows a
   * count it doesn't have.
   */
  count?: number | undefined;
}

export interface ModuleTabsProps {
  /** Names the tab bar for assistive technology, usually the module's name. */
  label: TextDescriptor;
  tabs: readonly ModuleTab[];
  /**
   * The `to` of the current tab, when the address alone can't tell: an item listed under one tab
   * or another by its state, or tabs told apart by a search parameter. By the address otherwise.
   */
  current?: string | undefined;
}

const isUnder = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

const isCurrent = (path: string, { to, end, also = [] }: ModuleTab) =>
  end ? path === to : [to, ...also].some((prefix) => isUnder(path, prefix));

/**
 * A module's own navigation between its pages, set apart from the app's rail. The tabs are links
 * (each opens a route), so Tab and Enter operate them. The current tab is announced as the current
 * page and marked by weight and a bar as well as colour. A tab's count sits beside its link and
 * describes it, so the link is named "Active" and described as "2". On a narrow screen the tabs
 * keep one line and scroll sideways.
 */
export function ModuleTabs({ label, tabs, current: currentTo }: ModuleTabsProps) {
  const text = useText();
  const id = useId();
  const { pathname } = useLocation();
  const current = tabs.findIndex((tab) =>
    currentTo === undefined ? isCurrent(pathname, tab) : tab.to === currentTo,
  );

  return (
    <nav aria-label={text(label)} className="border-border min-w-0 border-b">
      {/* Padding keeps the focus ring inside the scrolling list, which would clip it. */}
      <ul className="flex overflow-x-auto px-1 pt-1">
        {tabs.map((tab, index) => {
          const active = index === current;
          const countId = `${id}-${index}-count`;
          return (
            <li
              key={tab.to}
              className={cn(
                "flex shrink-0 items-center border-b-3",
                active ? "border-primary" : "border-transparent",
              )}
            >
              <Link
                to={tab.to}
                aria-current={active ? "page" : undefined}
                aria-describedby={tab.count === undefined ? undefined : countId}
                className={cn(
                  "inline-flex min-h-11 items-center px-4 whitespace-nowrap no-underline",
                  tab.count !== undefined && "pr-2",
                  active ? "text-primary font-bold" : "text-text-muted hover:text-text",
                )}
              >
                {text(tab.label)}
              </Link>
              {tab.count !== undefined && (
                <span
                  id={countId}
                  className="bg-selected/50 text-text mr-4 rounded-full px-2 text-sm font-semibold tabular-nums"
                >
                  {tab.count}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
