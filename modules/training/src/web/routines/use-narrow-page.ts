import { useSyncExternalStore } from "react";

/** Below Tailwind's `sm`, where the routine page takes its phone layout. */
const NARROW = media("(width < 40rem)");
/** Below Tailwind's `xl`, where the page is one column. */
const ONE_COLUMN = media("(width < 80rem)");

/** From here the routine editor lays an exercise's sets out as a table. */
const ROOM_FOR_TABLE = media("(width >= 48rem)");
/** The narrowest phones, where a table's cells keep to what a value needs. */
const TIGHT = media("(width < 22.5rem)");

/**
 * From 1180 px, the navigation rail included: a group of routines has room for more figures, and
 * its editor for the library beside it.
 */
const ROOM_BESIDE = media("(width >= 73.75rem)");

/** How React reads `query`: made once for each, as a new subscriber would listen afresh. */
function media(query: string) {
  return {
    subscribe: (changed: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", changed);
      return () => list.removeEventListener("change", changed);
    },
    isMatching: () => window.matchMedia(query).matches,
  };
}

const useMedia = ({ subscribe, isMatching }: ReturnType<typeof media>) =>
  useSyncExternalStore(subscribe, isMatching);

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

/** The most routines a group draws the muscles of, on its card or row. */
export const useMostFigures = () => (useMedia(ROOM_BESIDE) ? 4 : 2);

/** Whether a group's editor has room for the library or a preview beside it, unsqueezed. */
export const useRoomBeside = () => useMedia(ROOM_BESIDE);
