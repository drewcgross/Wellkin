import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useCallback, useRef } from "react";
import { focusIsLost, scrollerOf } from "../../routines/list-place.ts";

// Where the administrator was in the list of groups. The list goes while a group's editor is
// open, outside the catalogue's name and tabs, so its place is kept beside what it read.

interface Place {
  /** The group opened from it. */
  opened: string;
  scrolled: number;
}

const places = new WeakMap<QueryClient, Place>();

/** Marks a group's link in the list, so coming back can find it. */
export const GROUP_LINK = "data-group";

/** Puts the list back where it was left, on the group last opened from it. */
export function useGroupListPlace() {
  const queryClient = useQueryClient();
  const list = useRef<HTMLElement | null>(null);
  const restore = useCallback(
    (element: HTMLElement | null) => {
      list.current = element;
      const place = places.get(queryClient);
      if (element === null || place === undefined) return;
      places.delete(queryClient);
      const scroller = scrollerOf(element);
      if (scroller) scroller.scrollTop = place.scrolled;
      if (!focusIsLost()) return;
      element
        .querySelector<HTMLElement>(`[${GROUP_LINK}="${CSS.escape(place.opened)}"]`)
        ?.focus({ preventScroll: true });
    },
    [queryClient],
  );
  const leaveFor = (opened: string) => {
    const scroller = list.current && scrollerOf(list.current);
    places.set(queryClient, { opened, scrolled: scroller?.scrollTop ?? 0 });
  };
  return { list: restore, leaveFor };
}
