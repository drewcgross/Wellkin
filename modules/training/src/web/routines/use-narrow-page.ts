import { useSyncExternalStore } from "react";

/** Below Tailwind's `sm`, where the routine page takes its phone layout. */
const NARROW = "(width < 40rem)";
/** Below Tailwind's `xl`, where the page is one column. */
const ONE_COLUMN = "(width < 80rem)";

const useMedia = (query: string) =>
  useSyncExternalStore(
    (changed) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", changed);
      return () => media.removeEventListener("change", changed);
    },
    () => window.matchMedia(query).matches,
  );

/** For what CSS can't change on a phone: a table's headings, and that it takes focus to scroll. */
export const useNarrowPage = () => useMedia(NARROW);

/** For what CSS can't change where the page is one column: how short a long note is cut. */
export const useOneColumn = () => useMedia(ONE_COLUMN);
