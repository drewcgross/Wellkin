import { useSyncExternalStore } from "react";

/** Below Tailwind's `sm`, where the routine page takes its phone layout. */
const NARROW = "(width < 40rem)";
/** Below Tailwind's `xl`, where the page is one column. */
const ONE_COLUMN = "(width < 80rem)";

/** From here the routine editor lays an exercise's sets out as a table. */
const ROOM_FOR_TABLE = "(width >= 48rem)";
/** The narrowest phones, where a table's cells keep to what a value needs. */
const TIGHT = "(width < 22.5rem)";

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

/** For the editor's fields: a table of sets where there is room, else a list, tighter at 320. */
export const useEditorWidth = (): "wide" | "narrow" | "tight" => {
  const wide = useMedia(ROOM_FOR_TABLE);
  const tight = useMedia(TIGHT);
  return wide ? "wide" : tight ? "tight" : "narrow";
};
