import { type RefObject, useId, useLayoutEffect, useRef } from "react";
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

/** How much of the tab before the current one stays in view, to show that the row scrolls. */
const TAB_BEFORE_PX = 60;

/** Scrolls the row, never the page, to the tab at `index`, with part of the tab before it. */
function showTab(row: HTMLElement, index: number) {
  const tab = row.children[index];
  if (!tab) return;
  const { left, width } = tab.getBoundingClientRect();
  // A tab nearly as wide as the row is shown whole, with less of the one before.
  const before = Math.max(0, Math.min(TAB_BEFORE_PX, row.clientWidth - width));
  row.scrollLeft += left - row.getBoundingClientRect().left - before;
}

/**
 * Keeps the current tab in view in a row too narrow for all of them: when it becomes current, and
 * when the tabs change width, as they do once the font has loaded.
 */
function useCurrentTabInView(row: RefObject<HTMLElement | null>, current: number) {
  useLayoutEffect(() => {
    const list = row.current;
    if (!list) return undefined;
    // Observing reports each tab's first size too, before the page is painted, so this also shows
    // the tab on opening.
    const widths = new ResizeObserver(() => showTab(list, current));
    for (const tab of list.children) widths.observe(tab);
    return () => widths.disconnect();
  }, [row, current]);
}

/**
 * The rule under the tabs. The app frame caps its content at 90rem, 86rem inside its padding; at
 * that width the rule runs on to the edge of the content area. It does so as a border image, which
 * is only paint: the content area clips it and gains no sideways scroll.
 */
const RULE = cn(
  "after:border-border after:block after:border-b",
  "@min-[86rem]/tabs:after:[border-image:linear-gradient(var(--color-border),var(--color-border))_fill_0/0/0_100vw_0_0]",
);

/**
 * A module's own navigation between its pages, set apart from the app's rail. The tabs are links
 * (each opens a route), so Tab and Enter operate them. The current tab is announced as the current
 * page and marked by weight and a bar as well as colour. A tab's count sits beside its link and
 * describes it, so the link is named "Active" and described as "2". On a narrow screen the tabs
 * keep one line and scroll sideways, starting at the current one.
 */
export function ModuleTabs({ label, tabs, current: currentTo }: ModuleTabsProps) {
  const text = useText();
  const id = useId();
  const { pathname } = useLocation();
  const current = tabs.findIndex((tab) =>
    currentTo === undefined ? isCurrent(pathname, tab) : tab.to === currentTo,
  );

  const row = useRef<HTMLUListElement>(null);
  useCurrentTabInView(row, current);

  return (
    <nav aria-label={text(label)} className={cn("@container/tabs min-w-0", RULE)}>
      {/* Padding keeps the focus ring inside the scrolling list, which would clip it. */}
      <ul ref={row} className="flex overflow-x-auto px-1 pt-1">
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
