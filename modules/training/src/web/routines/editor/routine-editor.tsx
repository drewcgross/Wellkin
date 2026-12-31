import type { UnitSystem } from "@wellkin/core";
import {
  Button,
  ConfirmDialog,
  ContextualPanel,
  SaveBar,
  Sheet,
  UnsavedChangesGuard,
  useDeclareFocusedTask,
} from "@wellkin/core/web";
import { useEffect, useId, useRef, useState } from "react";
import { useLocation } from "react-router";
import type { Available } from "../../equipment-query.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import type { Routine } from "../routines-query.ts";
import { useOneColumn } from "../use-narrow-page.ts";
import { EditorContext } from "./editor-context.ts";
import { ExerciseLibrary } from "./exercise-library.tsx";
import { ADD_EXERCISE, ROUTINE_NAME } from "./field-anchor.ts";
import { Readiness } from "./readiness.tsx";
import { RoutineFields } from "./routine-fields.tsx";
import { StepList } from "./step-list.tsx";
import { useRoutineEditor } from "./use-routine-editor.ts";

const LIBRARY: TrainingText = { key: "modules.training.routines.editor.library" };

/**
 * A routine's whole draft on one page, saved at once, with the exercise library beside it where
 * there is room and over it where there isn't. Leaving with changes asks first.
 */
export function RoutineEditor({
  routine: opened,
  unitSystem,
  available,
  onCreated,
}: {
  /** The routine to edit; null for a new one. */
  routine: Routine | null;
  unitSystem: UnitSystem;
  available: Available | undefined;
  onCreated: (id: string) => void;
}) {
  const say = useTrainingText();
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const libraryHeading = useRef<HTMLHeadingElement>(null);
  const discardFrom = useRef<HTMLElement | null>(null);
  const hash = useLocation().hash.slice(1);
  const isBeside = !useOneColumn();
  // Beside a routine with nothing in it yet, the library is the way to start.
  const [isLibraryOpen, setLibraryOpen] = useState(isBeside && (opened?.steps.length ?? 0) === 0);
  const [isDiscarding, setDiscarding] = useState(false);
  // Text being typed reaches the draft as its field is left; until then it is unsaved too.
  const [isTyping, setTyping] = useState(false);
  useDeclareFocusedTask();

  const openLibrary = () => {
    setLibraryOpen(true);
    // The panel may be open already, so focus moves whether or not it shows anew.
    requestAnimationFrame(() => libraryHeading.current?.focus());
  };
  const { editor, isDirty, isNameAsked, reveal, saving, ...routine } = useRoutineEditor({
    opened,
    unitSystem,
    available,
    form,
    onCreated,
    onAddTo: openLibrary,
  });
  const { draft, width, marked } = editor;
  const isEmpty = draft.steps.length === 0;
  const isUnsaved = isDirty || isTyping;
  const page: TrainingText =
    routine.routine === null
      ? { key: "modules.training.routines.editor.page" }
      : {
          key: "modules.training.routines.editor.page.named",
          values: { name: routine.routine.name },
        };

  // A link to one of its fields opens the editor there.
  const linkedTo = useRef(hash);
  useEffect(() => {
    if (linkedTo.current !== "") reveal(linkedTo.current);
    linkedTo.current = "";
  });
  // What was just added or moved is brought into view, wherever it was done from.
  useEffect(() => {
    if (marked === null) return;
    form.current
      ?.querySelector(`[data-step="${CSS.escape(marked)}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [marked]);

  const closeLibrary = () => {
    setLibraryOpen(false);
    editor.focusNext(marked ?? ADD_EXERCISE);
  };
  const library = (headerClassName: string) => (
    <ExerciseLibrary
      destination={routine.destination}
      onAddToEnd={routine.addToEnd}
      used={routine.used}
      onAdd={(exercise) => void routine.add(exercise)}
      headerClassName={headerClassName}
    />
  );
  const addToEnd = () => {
    routine.addToEnd();
    openLibrary();
  };

  return (
    <EditorContext value={editor}>
      <h1 className="sr-only">
        {say({
          key: routine.isNew ? "modules.training.routines.new" : "modules.training.routines.editor",
        })}
      </h1>
      {/* Fills the frame's content area edge to edge, past the width it keeps other pages to: the
          form scrolls on its own, beside the library. */}
      <div className="-m-4 flex h-[calc(100dvh-4rem-1px)] min-h-0 sm:-m-8 min-[96rem]:w-[calc(100vw-6rem)]">
        <form
          ref={form}
          noValidate
          className="flex min-w-0 flex-1 flex-col overflow-y-auto"
          onInput={({ target }) => {
            // Rendering between a select's input and change events would put its old value back.
            if (!(target instanceof HTMLSelectElement)) setTyping(true);
          }}
          onBlur={() => setTyping(false)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || !(event.target instanceof HTMLInputElement)) return;
            // Enter finishes a value; it doesn't save the routine.
            event.preventDefault();
            setTyping(false);
          }}
          onSubmit={(event) => {
            event.preventDefault();
            routine.save();
          }}
        >
          <div className="w-full max-w-360 flex-1 px-4 pt-4 pb-8 md:px-6 md:pt-8 xl:px-8">
            <RoutineFields saved={routine.routine} isNameAsked={isNameAsked} />
            <div
              className={`mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 ${width === "wide" ? "mt-8" : "mt-5"}`}
            >
              <h2 className="text-2xl leading-[1.3]">
                {say({ key: "modules.training.routines.steps" })}
              </h2>
              <Readiness onOpen={reveal} />
            </div>
            {isEmpty ? (
              <NoSteps isLibraryBeside={isBeside && isLibraryOpen} onOpenLibrary={addToEnd} />
            ) : (
              <StepList />
            )}
            <div
              role="group"
              aria-labelledby={`${id}-add`}
              className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2"
            >
              <span
                id={`${id}-add`}
                className="text-text-muted basis-full font-semibold md:basis-auto"
              >
                {say({ key: "modules.training.routines.editor.addStep" })}
              </span>
              <Button name={ADD_EXERCISE} variant="secondary" onClick={addToEnd}>
                {say({ key: "modules.training.routines.editor.addStep.exercise" })}
              </Button>
            </div>
          </div>
          <div className="border-border bg-surface sticky bottom-0 z-3 border-t">
            <SaveBar
              dirty={isUnsaved}
              saving={saving.isSaving}
              saved={
                saving.isSaved
                  ? ({ key: "modules.training.routines.editor.saved" } satisfies TrainingText)
                  : null
              }
              failure={saving.failure}
              undo={routine.undo}
              onDiscard={() => {
                if (document.activeElement instanceof HTMLElement) {
                  discardFrom.current = document.activeElement;
                }
                setDiscarding(true);
              }}
            />
          </div>
        </form>
        {isLibraryOpen && isBeside && (
          <ContextualPanel
            heading={LIBRARY}
            closeLabel={
              { key: "modules.training.routines.editor.library.close" } satisfies TrainingText
            }
            onClose={closeLibrary}
            headingRef={libraryHeading}
          >
            {library("top-14 -mx-5 px-5 py-3")}
          </ContextualPanel>
        )}
      </div>
      {isLibraryOpen && !isBeside && (
        <Sheet
          title={say(LIBRARY)}
          fullScreenBelow={1280}
          onClose={closeLibrary}
          footer={
            <Button onClick={closeLibrary}>
              {say({ key: "modules.training.routines.editor.finished" })}
            </Button>
          }
        >
          {library("-top-5 -mx-6 -mt-5 px-6 pt-5 pb-3 sm:-top-3 sm:-mt-3 sm:pt-3")}
        </Sheet>
      )}
      <UnsavedChangesGuard dirty={isUnsaved} page={page} />
      <ConfirmDialog
        open={isDiscarding}
        onOpenChange={setDiscarding}
        returnFocusTo={discardFrom}
        title={{ key: "core.unsavedChanges.title" }}
        description={{ key: "core.unsavedChanges.description", values: { page: say(page) } }}
        confirmLabel={{ key: "core.unsavedChanges.discard" }}
        cancelLabel={{ key: "core.unsavedChanges.keepEditing" }}
        onConfirm={() => {
          routine.discard();
          // Discard has nothing left to do, so focus goes to the first field instead.
          discardFrom.current =
            form.current?.querySelector<HTMLElement>(`[name="${ROUTINE_NAME}"]`) ?? null;
        }}
      />
    </EditorContext>
  );
}

/** In place of the steps while there are none: where to start. */
function NoSteps({
  isLibraryBeside,
  onOpenLibrary,
}: {
  isLibraryBeside: boolean;
  onOpenLibrary: () => void;
}) {
  const say = useTrainingText();
  return (
    <div className="border-border-strong bg-surface flex flex-col items-start gap-2 rounded-xl border border-dashed px-6 py-8">
      <h3 className="text-lg">{say({ key: "modules.training.routines.editor.empty" })}</h3>
      <p className="text-text-muted">
        {say({
          key: isLibraryBeside
            ? "modules.training.routines.editor.empty.beside"
            : "modules.training.routines.editor.empty.about",
        })}
      </p>
      {!isLibraryBeside && (
        <Button variant="secondary" onClick={onOpenLibrary}>
          {say({ key: "modules.training.routines.editor.openLibrary" })}
        </Button>
      )}
    </div>
  );
}
