import { AddAction, Button } from "@wellkin/core/web";
import { useId, useState } from "react";
import { NOTE_MAX, SetKind } from "../../../routine/routine-document.ts";
import { setsOf } from "../../../routine/set-summary.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { EachSide, StepNote } from "../step-parts.tsx";
import { targetCell } from "../target-text.ts";
import { ClosedSets } from "./closed-sets.tsx";
import type { DraftExercise } from "./draft-steps.ts";
import { contextOf, useEditor } from "./editor-context.ts";
import { inStep } from "./editor-state.ts";
import { NoteField } from "./note-field.tsx";
import { OwnSets } from "./own-sets.tsx";
import { customizeSets } from "./customize-sets.ts";
import { isOneEffort } from "./set-aim.ts";
import { SharedSets } from "./shared-sets.tsx";
import { StepMenu } from "./step-menu.tsx";
import { StepNotices } from "./step-notices.tsx";
import { areSetsOwn, noteField } from "./unusable-text.ts";

const COUNT = {
  [SetKind.WarmUp]: "modules.training.routines.sets.warmUp",
  [SetKind.Working]: "modules.training.routines.sets.working",
} as const;

const PADDING = { wide: "p-5", narrow: "p-4", tight: "px-3 py-4" } as const;

/**
 * An exercise step: its sets edited together while they are the same, or one by one once the
 * user asks to or they differ; then closing it sums them up.
 */
export function ExerciseCard({ step, number }: { step: DraftExercise; number: number }) {
  const say = useTrainingText();
  const id = useId();
  const editor = useEditor();
  const [isNoteOpen, setNoteOpen] = useState(false);
  const isOpen = editor.openSteps.has(step.id);
  const isOwn = areSetsOwn(step, editor.draft.unusable);
  const isMarked = editor.marked === step.id;
  const addNote = () => {
    setNoteOpen(true);
    editor.focusNext(noteField(step.id));
  };
  const hasNote = step.note !== null || isNoteOpen;
  const isWide = editor.width === "wide";
  return (
    <li>
      <section
        data-step={step.id}
        tabIndex={-1}
        aria-labelledby={`${id}-number ${id}-name`}
        className={`bg-surface rounded-xl ${isMarked ? "border-primary border-2" : "border-border border"} ${PADDING[editor.width]}`}
      >
        <div className="flex items-start gap-2">
          <span
            id={`${id}-number`}
            className="text-text-muted w-6 shrink-0 pt-0.5 font-semibold tabular-nums"
          >
            {number}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 id={`${id}-name`} className="text-lg leading-snug [overflow-wrap:anywhere]">
                {editor.nameOf(step)}
              </h3>
              <EachSide meaning={step.meaning} tone="muted" />
            </div>
            {(isOpen || isOwn) && (
              <p className="text-text-muted text-sm">
                <SetsLine step={step} />
              </p>
            )}
          </div>
          <div className="-mt-2.5 flex shrink-0 items-center gap-1">
            {(isOpen || isOwn) && (
              <Button
                variant="link"
                aria-expanded={isOpen}
                aria-describedby={`${id}-name`}
                onClick={() => editor.setOpen(step.id, !isOpen)}
              >
                {say({
                  key: isOpen
                    ? "modules.training.routines.editor.finished"
                    : "modules.training.routines.editor.editSets",
                })}
              </Button>
            )}
            <StepMenu step={step} />
          </div>
        </div>
        <div
          className={`mt-3 flex flex-col ${isOpen || isOwn ? "gap-2" : "gap-3"} ${isWide ? "ps-8" : ""}`}
        >
          <StepNotices step={step} nameId={`${id}-name`} />
          {isOpen ? (
            <OwnSets step={step} {...(hasNote ? {} : { onAddNote: addNote })} />
          ) : isOwn ? (
            <ClosedSets step={step} />
          ) : (
            <SharedSets step={step} />
          )}
          {isOwn && !isOpen ? (
            <StepNote note={step.note} tone="muted" />
          ) : (
            hasNote && (
              <NoteField
                name={noteField(step.id)}
                label={{ key: "modules.training.routines.editor.exerciseNote" }}
                value={step.note ?? ""}
                max={NOTE_MAX}
                onChange={(note) => {
                  // Emptied, it stays open to be written again.
                  setNoteOpen(true);
                  editor.change(
                    inStep(step.id, (current) => ({ ...current, note: note === "" ? null : note })),
                  );
                }}
              />
            )
          )}
          {!isOpen && !isOwn && (
            <div className="flex flex-wrap gap-x-6">
              {!isOneEffort(step) && (
                <Button variant="link" onClick={() => customizeSets(editor, step)}>
                  {say({ key: "modules.training.routines.editor.customize" })}
                </Button>
              )}
              {!hasNote && (
                <AddAction
                  label={{ key: "modules.training.routines.editor.addNote" } satisfies TrainingText}
                  onClick={addNote}
                />
              )}
            </div>
          )}
        </div>
      </section>
    </li>
  );
}

/** How many sets there are, and how far each of several goes where that is the same for all. */
function SetsLine({ step }: { step: DraftExercise }) {
  const say = useTrainingText();
  const editor = useEditor();
  const [warmUp, working] = [SetKind.WarmUp, SetKind.Working].map(
    (kind) => setsOf(step, kind).length,
  );
  if (warmUp) {
    return [
      say({ key: COUNT[SetKind.WarmUp], values: { count: warmUp } }),
      ...(working ? [say({ key: COUNT[SetKind.Working], values: { count: working } })] : []),
    ].join(" · ");
  }
  const context = contextOf(editor, step);
  const distances = new Set(
    step.sets.map(({ targets }) => targetCell(targets, "distance", context)),
  );
  const [distance] = distances;
  return [
    say({ key: "modules.training.routines.sets.total", values: { count: step.sets.length } }),
    ...(step.sets.length > 1 && distances.size === 1 && distance
      ? [say({ key: "modules.training.routines.editor.each", values: { distance } })]
      : []),
  ].join(" · ");
}
