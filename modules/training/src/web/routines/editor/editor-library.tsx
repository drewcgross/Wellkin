import { Button, ContextualPanel, Sheet } from "@wellkin/core/web";
import { type RefObject, useRef } from "react";
import type { ExerciseSummary } from "../../exercises-query.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { ExerciseLibrary, useResultsText } from "./exercise-library.tsx";
import { ExercisePreviewPopover, ExercisePreviewSheet } from "./exercise-preview.tsx";
import { LibraryFiltersSheet } from "./library-filters.tsx";
import type { Destination } from "./step-operations.ts";
import { useLibraryView } from "./use-library-view.ts";

const LIBRARY: TrainingText = { key: "modules.training.routines.editor.library" };

/**
 * The exercise library where the editor shows it: a panel beside the routine, or over it where
 * there isn't room, on a tablet as on a phone. An exercise previews in a popover by the panel, or
 * in a sheet over the library. Rendered open or not, so that it is kept as the user left it.
 * Nothing in it is part of the routine: only adding an exercise changes the draft.
 */
export function EditorLibrary({
  isOpen,
  isBeside,
  onClose,
  headingRef,
  destination,
  onAddToEnd,
  used,
  onAdd,
}: {
  isOpen: boolean;
  isBeside: boolean;
  onClose: () => void;
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** Where an exercise is added, or whose it replaces. */
  destination: Destination;
  onAddToEnd: () => void;
  /** The exercises the routine has already. */
  used: ReadonlySet<string>;
  onAdd: (exercise: ExerciseSummary) => void;
}) {
  const say = useTrainingText();
  const view = useLibraryView(isOpen);
  const results = useResultsText(view);
  const panel = useRef<HTMLDivElement>(null);
  if (!isOpen) return null;

  const close = () => {
    view.preview(null);
    if (!isBeside) view.setFiltersOpen(false);
    onClose();
  };
  const closePreview = () => {
    // A sheet gives focus back by itself; the popover's goes to the row it was opened from, or
    // to the library if that is no longer listed.
    const row = panel.current?.querySelector<HTMLElement>(
      `[data-exercise="${CSS.escape(view.previewed?.id ?? "")}"]`,
    );
    row?.focus();
    if (panel.current && document.activeElement !== row) headingRef.current?.focus();
    view.preview(null);
  };
  const library = (headerClassName: string) => (
    <ExerciseLibrary
      view={view}
      isBeside={isBeside}
      destination={destination}
      onAddToEnd={onAddToEnd}
      used={used}
      onAdd={onAdd}
      headerClassName={headerClassName}
    />
  );
  const { previewed } = view;
  const addPreviewed = () => {
    if (previewed) onAdd(previewed);
    closePreview();
  };

  if (isBeside) {
    return (
      // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Esc, from anywhere in the library, puts its preview away
      <div
        ref={panel}
        className="relative flex shrink-0"
        onKeyDown={(event) => {
          if (event.key === "Escape" && !event.defaultPrevented && previewed) closePreview();
        }}
      >
        <ContextualPanel
          heading={LIBRARY}
          closeLabel={
            { key: "modules.training.routines.editor.library.close" } satisfies TrainingText
          }
          onClose={close}
          headingRef={headingRef}
        >
          {library("top-14 -mx-5 px-5 py-3")}
        </ContextualPanel>
        {previewed && (
          <ExercisePreviewPopover
            key={previewed.id}
            exercise={previewed}
            destination={destination}
            onAdd={addPreviewed}
            onClose={closePreview}
          />
        )}
      </div>
    );
  }
  return (
    <>
      <Sheet
        title={say(LIBRARY)}
        fullScreenBelow={1280}
        onClose={close}
        footer={
          <Button onClick={close}>
            {say({ key: "modules.training.routines.editor.finished" })}
          </Button>
        }
      >
        {library("-top-5 -mx-6 -mt-5 px-6 pt-5 pb-3 sm:-top-3 sm:mx-0 sm:-mt-3 sm:px-0 sm:pt-6")}
      </Sheet>
      {view.areFiltersOpen && view.query.status === "success" && (
        <LibraryFiltersSheet view={view} results={results} {...view.query.data} />
      )}
      {previewed && (
        <ExercisePreviewSheet
          exercise={previewed}
          destination={destination}
          onAdd={addPreviewed}
          onClose={closePreview}
        />
      )}
    </>
  );
}
