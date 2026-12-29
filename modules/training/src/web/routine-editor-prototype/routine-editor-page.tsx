/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). The routine editor as drawn on the approved boards: the page, its save bar,
// and the library beside it (wide), over it (tablet) or as a sheet (phone).
import {
  Button,
  ConfirmDialog,
  useDeclareFocusedTask,
  ContextualPanel,
  SaveBar,
  Sheet,
  saveFailure,
} from "@wellkin/core/web";
import { X } from "lucide-react";
import { useRef, useState } from "react";
import { EditorContext, type EditorContextValue, useMedia, useWidth } from "./context.tsx";
import { type EditorUi, useEditor } from "./editor-state.ts";
import type { Units } from "./estimate.ts";
import { ExerciseCard } from "./exercise-card.tsx";
import { ExercisePreview } from "./exercise-preview.tsx";
import { Filters, type LibraryUi, LibraryHeader, LibraryList, useLibrary } from "./library.tsx";
import type { Routine } from "./model.ts";
import { MoveIntoDialog } from "./move-into-dialog.tsx";
import { addStep, type NewStepKind } from "./operations.ts";
import { Readiness, RoutineHeader } from "./routine-header.tsx";
import { SeriesCard } from "./series-card.tsx";
import { InstructionRow, SupportingRow } from "./supporting-step.tsx";
import { PrototypeText, t } from "./text.tsx";

const ADD: { kind: NewStepKind; label: string }[] = [
  { kind: "exercise", label: "Exercise" },
  { kind: "series", label: "Series" },
  { kind: "warmUp", label: "Warm-up" },
  { kind: "cooldown", label: "Cooldown" },
  { kind: "rest", label: "Rest" },
  { kind: "instruction", label: "Instruction" },
];

export interface RoutineEditorPrototypeProps {
  routine: Routine;
  ui?: EditorUi & {
    library?: boolean;
    libraryUi?: LibraryUi;
    moveInto?: string;
    discard?: boolean;
    filtersSheet?: boolean;
    /** The name as last saved, when the draft's differs (an emptied name). */
    savedName?: string;
    /** A routine not yet saved: the breadcrumb reads Training / New routine. */
    isNew?: boolean;
  };
  units?: Units;
}

export function RoutineEditorPrototype(props: RoutineEditorPrototypeProps) {
  return (
    <PrototypeText>
      <Editor {...props} />
    </PrototypeText>
  );
}

function Editor({ routine, ui = {}, units = "metric" }: RoutineEditorPrototypeProps) {
  const editor = useEditor(routine, ui);
  const width = useWidth();
  const besideFrom1280 = useMedia("(min-width: 1280px)");
  const lib = useLibrary(ui.libraryUi);
  const count = lib.groups.reduce((n, g) => n + g.exercises.length, 0);
  const [moving, setMoving] = useState<string | null>(ui.moveInto ?? null);
  const [confirmDiscard, setConfirmDiscard] = useState(ui.discard ?? false);
  const [filtersSheet, setFiltersSheet] = useState(ui.filtersSheet ?? false);
  const discardRef = useRef<HTMLElement>(null);
  const savedName = useRef(ui.savedName ?? routine.name).current;
  // A focused task: the app frame hides its rail on a phone.
  useDeclareFocusedTask();

  const ctx: EditorContextValue = {
    editor,
    width,
    units,
    moveInto: setMoving,
    addFromLibrary: (destination) => {
      editor.setDestination(destination);
      editor.setLibrary(true);
    },
  };
  const wide = width === "wide";
  // Side padding 8 wide, 6 on a tablet (below 1280), 4 on a phone and at 320.
  const pad = wide ? (besideFrom1280 ? "p-8" : "px-6 py-8") : "px-4 pt-4 pb-8";

  const onAdd = (kind: NewStepKind, label: string) => {
    if (kind === "exercise") return ctx.addFromLibrary({ kind: "end" });
    editor.structural((r) => {
      const made = addStep(r, kind as Exclude<NewStepKind, "exercise">);
      return { ...made, message: `${label} added` };
    });
    if (kind === "series") {
      // A new series opens the library pointed at it.
      window.setTimeout(() => {
        const last = editor.draft.steps.at(-1);
        if (last) ctx.addFromLibrary({ kind: "series", id: last.id });
      });
    }
  };

  const steps = editor.draft.steps;
  const closeLibrary = () => {
    editor.setLibrary(false);
    lib.setPreview(null);
  };

  const libraryBody = (header: string, inline: boolean) => (
    <div className="flex flex-col gap-3">
      <LibraryHeader lib={lib} className={header} />
      <LibraryList lib={lib} inlineFilters={inline} onFilters={() => setFiltersSheet(true)} />
    </div>
  );

  let library: React.ReactNode = null;
  if (editor.library) {
    if (besideFrom1280)
      library = (
        <div className="relative flex min-h-0 shrink-0 self-stretch">
          <ContextualPanel
            heading={t("Exercise library")}
            closeLabel={t("Close exercise library")}
            onClose={closeLibrary}
          >
            {libraryBody("top-14 -mx-5 px-5 py-3", true)}
          </ContextualPanel>
          {lib.previewed && (
            <ExercisePreview exercise={lib.previewed} onClose={() => lib.setPreview(null)} />
          )}
        </div>
      );
    else if (wide)
      library = (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="tl-h"
          className="bg-surface fixed inset-0 z-20 flex flex-col"
        >
          <div className="border-border flex items-center justify-between gap-3 border-b px-6 py-3">
            <h2 id="tl-h" className="font-heading text-text-strong text-2xl font-bold">
              Exercise library
            </h2>
            <button
              type="button"
              aria-label="Close exercise library"
              onClick={closeLibrary}
              className="text-text inline-flex size-11 items-center justify-center rounded-md"
            >
              <X aria-hidden className="size-6" />
            </button>
          </div>
          <div className="mx-auto w-full max-w-[880px] px-6 pt-3">
            <LibraryHeader lib={lib} className="top-0 py-3" />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="relative mx-auto flex max-w-[880px] flex-col gap-3 px-6 pt-3 pb-6">
              <LibraryList lib={lib} inlineFilters onFilters={() => {}} />
            </div>
          </div>
          <div className="border-border flex justify-end border-t px-6 py-3">
            <Button variant="primary" onClick={closeLibrary}>
              Done
            </Button>
          </div>
          {lib.previewed && (
            <ExercisePreview exercise={lib.previewed} onClose={() => lib.setPreview(null)} />
          )}
        </div>
      );
    else
      library = (
        <>
          <Sheet
            title="Exercise library"
            onClose={closeLibrary}
            footer={
              <Button variant="primary" onClick={closeLibrary}>
                Done
              </Button>
            }
          >
            {libraryBody("-top-6 -mx-6 -mt-5 px-6 pt-6 pb-3", false)}
          </Sheet>
          {filtersSheet && (
            <Sheet
              title="Filters"
              onClose={() => setFiltersSheet(false)}
              footer={
                <Button variant="primary" onClick={() => setFiltersSheet(false)}>
                  {`Show ${count} ${count === 1 ? "exercise" : "exercises"}`}
                </Button>
              }
              action={
                <Button
                  variant="link"
                  onClick={() => {
                    lib.setActivity([]);
                    lib.setEquipment([]);
                  }}
                >
                  Clear filters
                </Button>
              }
            >
              <Filters lib={lib} boxed={false} />
            </Sheet>
          )}
          {lib.previewed && (
            <ExercisePreview exercise={lib.previewed} onClose={() => lib.setPreview(null)} />
          )}
        </>
      );
  }

  const failure =
    editor.save === "failed"
      ? saveFailure("internal", () => {})
      : editor.save === "conflict"
        ? saveFailure("conflict", () => editor.discard())
        : null;

  return (
    <EditorContext.Provider value={ctx}>
      {/* Fills the frame's main edge to edge, as drawn: its own scroll, the library beside it. */}
      <div className="-m-4 flex h-[calc(100dvh-4rem-1px)] min-h-0 sm:-m-8">
        {/* Menus 220px at least, as drawn: core's ActionMenu is 160px (a change for core). */}
        <form
          className="flex min-w-0 flex-1 flex-col overflow-y-auto [&_[role=menu]]:min-w-[220px]"
          onSubmit={(e) => {
            e.preventDefault();
            editor.saveNow();
          }}
        >
          <div className={`w-full max-w-[1440px] flex-1 ${pad}`}>
            <RoutineHeader savedName={savedName} isNew={ui.isNew ?? false} />
            <div
              className={`mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 ${wide ? "mt-8" : "mt-5"}`}
            >
              <h2 className="font-heading text-text-strong text-2xl leading-[1.3] font-bold">
                Steps
              </h2>
              <Readiness />
            </div>
            {steps.length === 0 ? (
              <div
                id="rf-add-exercise"
                tabIndex={-1}
                className="border-border-strong bg-surface flex flex-col items-start gap-2 rounded-xl border border-dashed px-6 py-8"
              >
                <p className="font-heading text-text-strong text-lg font-bold">No steps yet</p>
                <p className="text-text-muted">
                  {besideFrom1280 && editor.library
                    ? "Add an exercise from the library beside this, or choose a step below."
                    : "Add an exercise from the library, or choose a step below."}
                </p>
                {!(besideFrom1280 && editor.library) && (
                  <Button variant="secondary" onClick={() => ctx.addFromLibrary({ kind: "end" })}>
                    Open the exercise library
                  </Button>
                )}
              </div>
            ) : (
              <ol className="flex flex-col gap-3">
                {steps.map((s) => (
                  <li key={s.id}>
                    {s.kind === "exercise" && <ExerciseCard step={s} />}
                    {s.kind === "series" && <SeriesCard series={s} />}
                    {s.kind === "instruction" && <InstructionRow step={s} />}
                    {(s.kind === "warmUp" || s.kind === "cooldown" || s.kind === "rest") && (
                      <SupportingRow step={s} />
                    )}
                  </li>
                ))}
              </ol>
            )}
            <div
              role="group"
              aria-labelledby="add-step-l"
              className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2"
            >
              {/* On a phone the label sits above, so the buttons wrap to two rows (board 02). */}
              <span
                id="add-step-l"
                className={`text-text-muted font-semibold ${wide ? "" : "basis-full"}`}
              >
                Add a step
              </span>
              {ADD.map((a) => (
                <Button key={a.kind} variant="secondary" onClick={() => onAdd(a.kind, a.label)}>
                  {a.label}
                </Button>
              ))}
            </div>
          </div>
          <div className="border-border bg-surface sticky bottom-0 z-[3] border-t">
            <SaveBar
              dirty={editor.dirty}
              saving={editor.save === "saving"}
              saved={editor.save === "saved" ? t("Routine saved") : null}
              failure={failure}
              onDiscard={() => setConfirmDiscard(true)}
              undo={editor.undo ? { message: t(editor.undo), onUndo: editor.undoLast } : null}
            />
          </div>
        </form>
        {library}
      </div>
      {moving && <MoveIntoDialog stepId={moving} onClose={() => setMoving(null)} />}
      <ConfirmDialog
        open={confirmDiscard}
        onOpenChange={setConfirmDiscard}
        returnFocusTo={discardRef}
        title={{ key: "core.unsavedChanges.title" }}
        description={{ key: "core.unsavedChanges.description", values: { page: savedName } }}
        confirmLabel={{ key: "core.unsavedChanges.discard" }}
        cancelLabel={{ key: "core.unsavedChanges.keepEditing" }}
        onConfirm={() => {
          editor.discard();
          setConfirmDiscard(false);
        }}
      />
    </EditorContext.Provider>
  );
}
