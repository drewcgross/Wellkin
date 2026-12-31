import { useRef, useState } from "react";
import { useRoomBeside } from "../../routines/use-narrow-page.ts";
import { ADD_ROUTINES } from "./group-field.ts";

/** What a preview gives focus back to when it closes: a control of the form, or the library. */
export type PreviewedFrom = { control: string } | "library";

/** What is beside the group, or over it where there isn't room. */
type Side =
  | {
      show: "library";
      /** Where focus goes as it opens: its heading, the routine just previewed, or nowhere. */
      focus: "heading" | { routine: string } | null;
    }
  | { show: "preview"; routine: string; from: PreviewedFrom };

/**
 * The library or a routine's preview: one at a time, but for a sheet, which previews over the
 * library. The library keeps its search and scroll while a routine it holds is previewed.
 */
export function useGroupSide({
  isNew,
  focusNext,
}: {
  isNew: boolean;
  /** Moves focus to a control of the form. */
  focusNext: (control: string) => void;
}) {
  const isBeside = useRoomBeside();
  // A new group starts with choosing its routines, where that leaves the group in view.
  const [side, setSide] = useState<Side | null>(
    isNew && isBeside ? { show: "library", focus: null } : null,
  );
  const [search, setSearch] = useState("");
  const scrolledTo = useRef(0);
  const previewed = side?.show === "preview" ? side : null;
  return {
    isBeside,
    /** Whether the library is on the page, also under a preview. */
    library:
      side?.show === "library"
        ? { focus: side.focus }
        : !isBeside && previewed?.from === "library"
          ? { focus: null }
          : null,
    previewed,
    search,
    setSearch,
    scrolledTo,
    openLibrary: () => {
      setSearch("");
      scrolledTo.current = 0;
      setSide({ show: "library", focus: "heading" });
    },
    closeLibrary: () => {
      setSide(null);
      focusNext(ADD_ROUTINES);
    },
    preview: (routine: string, from: PreviewedFrom) => setSide({ show: "preview", routine, from }),
    closePreview: () => {
      if (previewed === null) return;
      if (previewed.from === "library") {
        setSide({ show: "library", focus: { routine: previewed.routine } });
      } else {
        setSide(null);
        focusNext(previewed.from.control);
      }
    },
  };
}

export type GroupSide = ReturnType<typeof useGroupSide>;
