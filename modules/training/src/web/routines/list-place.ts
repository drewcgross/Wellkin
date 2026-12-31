import { type RefCallback, useCallback, useEffect, useRef, useState } from "react";

/** Where the user was in the list, and what they last opened from it. */
export interface ListPlace {
  /** Goes on the list: puts the user back where they were, on the routine they last opened. */
  list: RefCallback<HTMLElement>;
  /** Whether the page now shown was reached from another in this tab, not opened directly. */
  arrived: boolean;
  /** The next list is another view, not the one left: it opens at its start. */
  startOver: () => void;
}

/** Marks a routine's link in the list, so coming back can find it. */
export const ROUTINE_LINK = "data-routine";

/** What scrolls `element`: the app frame's content area, or the page itself. */
export function scrollerOf(element: Element): Element | null {
  for (let at = element.parentElement; at !== null; at = at.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(at).overflowY)) return at;
  }
  return document.scrollingElement;
}

/** Whether what had focus went with the last page, so the new one must take it. */
export const focusIsLost = () =>
  document.activeElement === null || document.activeElement === document.body;

/**
 * Keeps the user's place in the list while a routine is open; `selected` is the open one's id.
 * Transient, like the closed groups: a reload starts from the top.
 */
export function useListPlace(selected: string | undefined): ListPlace {
  const [first] = useState({ selected });
  const [moved, setMoved] = useState(false);
  if (!moved && first.selected !== selected) setMoved(true);
  const opened = useRef<string>(undefined);
  const scrolled = useRef(0);
  const afresh = useRef(false);
  useEffect(() => {
    if (selected !== undefined) opened.current = selected;
  }, [selected]);
  const list = useCallback((element: HTMLElement | null) => {
    if (element === null) return undefined;
    const scroller = scrollerOf(element);
    if (afresh.current) {
      afresh.current = false;
      if (scroller) scroller.scrollTop = 0;
      if (focusIsLost()) element.focus({ preventScroll: true });
    } else if (opened.current !== undefined) {
      if (scroller) scroller.scrollTop = scrolled.current;
      if (focusIsLost()) {
        // The browser scrolls to it if previous and next left the list's view of it behind.
        const row = element.querySelector<HTMLElement>(`[${ROUTINE_LINK}="${opened.current}"]`);
        // Retired since, it is no longer listed.
        if (row) row.focus();
        else element.focus({ preventScroll: true });
      }
    }
    // React runs this before it takes the list out, while it still holds its place.
    return () => {
      scrolled.current = scroller?.scrollTop ?? 0;
    };
  }, []);
  const startOver = useCallback(() => {
    afresh.current = true;
  }, []);
  return { list, arrived: moved, startOver };
}
