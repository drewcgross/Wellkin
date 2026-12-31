import { Button, FieldLine } from "@wellkin/core/web";
import { useId, useState } from "react";
import { NOTE_MAX } from "../../../routine/routine-document.ts";
import { useTrainingText } from "../../training-text.ts";
import { EachSide } from "../step-parts.tsx";
import { ClosedRounds } from "./closed-sets.tsx";
import type { DraftExercise } from "./draft-steps.ts";
import { useEditor } from "./editor-context.ts";
import { exerciseAt, inStep } from "./editor-state.ts";
import { GoBy } from "./go-by.tsx";
import { NoteField } from "./note-field.tsx";
import { editRounds, editRoundsField, Rounds, useRoomInSeries } from "./rounds.tsx";
import { Aim } from "./set-aim.ts";
import { SharedEstimate, SharedTargets } from "./shared-targets.tsx";
import { StepMenu } from "./step-menu.tsx";
import { AimSelect, setAim } from "./target-fields.tsx";
import { hasNotices } from "./step-news.ts";
import { StepNotices } from "./step-notices.tsx";
import { areSetsOwn, noteField } from "./unusable-text.ts";

/**
 * An exercise of a series. Its rounds are edited together while they are the same, on one line
 * with its name where there is room, or one by one once the user asks to or they differ.
 */
export function SeriesExerciseRow({ id, label }: { id: string; label: string }) {
  const say = useTrainingText();
  const nameId = useId();
  const editor = useEditor();
  const [isNoteOpen, setNoteOpen] = useState(false);
  const { ref, hasRoom } = useRoomInSeries<HTMLLIElement>();
  const step = exerciseAt(editor.draft, id);
  if (step === undefined) return null;
  // One round has nothing to vary, so it is never open.
  const isOpen = editor.openSteps.has(id) && step.sets.length > 1;
  const isByRound = isOpen || areSetsOwn(step, editor.draft.unusable);
  const isWide = editor.width === "wide";
  // A notice stands between the name and what it is about.
  const isInline = isWide && hasRoom && !isByRound && !hasNotices(editor.view, step);
  const isMarked = editor.marked === id;
  const hasNote = step.note !== null || isNoteOpen;
  // On the narrowest phones it goes under the rounds, or it would break the name.
  const isTight = editor.width === "tight";
  const editButton = isByRound && !isOpen && (
    <Button
      variant="link"
      name={editRoundsField(id)}
      className="self-start"
      aria-describedby={`${nameId}-name`}
      onClick={() => editRounds(editor, step)}
    >
      {say({ key: "modules.training.routines.editor.editRounds" })}
    </Button>
  );
  return (
    <li ref={ref} className="border-border border-t">
      <div
        data-step={id}
        role="group"
        aria-labelledby={`${nameId}-label ${nameId}-name`}
        tabIndex={-1}
        className={`py-3 ${isMarked ? "outline-primary rounded-md outline-2" : ""}`}
      >
        <div className="flex items-start gap-2">
          <span
            id={`${nameId}-label`}
            className={`text-text-muted flex min-w-7 shrink-0 font-semibold tabular-nums ${isInline ? "min-h-11 items-center" : "pt-0.5"}`}
          >
            {label}
          </span>
          <div
            className={`flex min-w-0 flex-1 ${isInline ? "flex-wrap items-start gap-x-3 gap-y-2" : ""}`}
          >
            <div
              className={`flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 ${isInline ? "min-h-11 basis-32" : "pt-0.5"}`}
            >
              <h4
                id={`${nameId}-name`}
                className="text-base leading-snug font-bold [overflow-wrap:anywhere] text-inherit"
              >
                {editor.nameOf(step)}
              </h4>
              <EachSide meaning={step.meaning} tone="brand" />
            </div>
            {isInline && <SharedRounds step={step} />}
          </div>
          <div className={`flex shrink-0 items-center ${isInline ? "" : "-mt-2.5"}`}>
            {!isTight && editButton}
            <StepMenu
              step={step}
              onAddNote={
                hasNote
                  ? undefined
                  : () => {
                      setNoteOpen(true);
                      editor.focusNext(noteField(id));
                    }
              }
            />
          </div>
        </div>
        <div
          className={`flex flex-col gap-2 empty:hidden ${isInline ? "" : "mt-2"} ${isWide && (hasRoom || !isOpen) ? "pl-9" : ""}`}
        >
          <StepNotices step={step} nameId={`${nameId}-name`} />
          {isOpen ? (
            <Rounds step={step} hasRoom={hasRoom} />
          ) : isByRound ? (
            <>
              <ClosedRounds step={step} />
              {isTight && editButton}
            </>
          ) : (
            !isInline && <SharedRounds step={step} />
          )}
          {!isByRound && step.sets[0] && (
            <SharedEstimate step={step} set={step.sets[0]} tone="brand" />
          )}
          {hasNote && (
            // With the fields beside the name, nothing else keeps it off them.
            <div className={isInline ? "first:mt-2" : undefined}>
              <NoteField
                name={noteField(id)}
                label={{ key: "modules.training.routines.editor.exerciseNote" }}
                labelHidden
                value={step.note ?? ""}
                max={NOTE_MAX}
                onChange={(note) => {
                  // Emptied, it stays open to be written again.
                  setNoteOpen(true);
                  editor.change(
                    inStep(id, (current) => ({ ...current, note: note === "" ? null : note })),
                  );
                }}
              />
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

/** What every round aims at, edited together. The aim is in the menu, but for one to failure. */
function SharedRounds({ step }: { step: DraftExercise }) {
  const editor = useEditor();
  const [first] = step.sets;
  if (first === undefined) return null;
  return (
    <div className="flex max-w-full flex-col gap-2">
      <GoBy step={step}>
        <FieldLine>
          {setAim(editor, step, first) === Aim.ToFailure && (
            <AimSelect
              step={step}
              set={first}
              every
              label={{ key: "modules.training.routines.editor.roundAim" }}
            />
          )}
          <SharedTargets step={step} set={first} />
        </FieldLine>
      </GoBy>
    </div>
  );
}
