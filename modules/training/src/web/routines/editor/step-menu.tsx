import { ActionMenu, type ActionMenuItem, ConfirmDialog } from "@wellkin/core/web";
import { useRef, useState } from "react";
import { SETS_MAX, StepKind } from "../../../routine/routine-document.ts";
import { stepNumber } from "../../../routine/routine-readiness.ts";
import { recoveryBetweenSets } from "../../../routine/set-summary.ts";
import type { TrainingText } from "../../training-text.ts";
import { customizeSets } from "./customize-sets.ts";
import type { DraftExercise, DraftSeries, DraftStep, DraftSupporting } from "./draft-steps.ts";
import { type Editor, isInSeries, useEditor } from "./editor-context.ts";
import { ADD_EXERCISE } from "../field-anchor.ts";
import { goByOf } from "./go-by.tsx";
import { MoveIntoDialog } from "./move-into-dialog.tsx";
import { offered } from "./offered.ts";
import { editRounds } from "./rounds.tsx";
import { canAddAfter, canDuplicate, canMoveOut, canVaryRounds } from "./routine-room.ts";
import {
  lostOutOfSeries,
  moveOutOfSeries,
  seriesToJoin,
  startsSeries,
} from "./series-operations.ts";
import { FIELD_OF, isOneEffort } from "./set-aim.ts";
import { aimItems } from "./set-rows.ts";
import { recoveryNoteItem } from "./step-notes.ts";
import { canMoveStep, moveStep, removeStep } from "./step-operations.ts";
import { besideStep, seriesHolding, seriesIn } from "./step-places.ts";
import { aimAt } from "./target-fields.tsx";
import { areSetsOwn, targetFieldName } from "./unusable-text.ts";
import { useStepName } from "./use-place-text.ts";

/**
 * What can be done to a step of any kind, in a series or not; what it can't do is left out. An
 * exercise in a series comes as a step whose sets are its rounds.
 */
export function StepMenu({
  step,
  onAddNote,
}: {
  step: DraftExercise | DraftSeries | DraftSupporting;
  /** Opens a note on the step, where nothing else on it does. */
  onAddNote?: (() => void) | undefined;
}) {
  const editor = useEditor();
  const stepName = useStepName();
  const button = useRef<HTMLButtonElement>(null);
  const [isMoving, setMoving] = useState(false);
  const [isAsking, setAsking] = useState(false);
  const { draft } = editor;
  const name = editor.nameOf(step);
  const series = seriesHolding(draft, step.id);
  const canMoveIn =
    series === undefined && (startsSeries(step) || seriesToJoin(draft, step.id).length > 0);
  const move = (by: -1 | 1, done: "movedUp" | "movedDown") =>
    editor.changeUndoably((current) => moveStep(current, step.id, by), {
      done: { key: `modules.training.routines.editor.done.${done}`, values: { name } },
      stepId: step.id,
    });
  const lostOut = series === undefined ? 0 : lostOutOfSeries(draft, step.id);
  const moveOut = () => {
    if (series === undefined) return;
    // Named as it reads once the step has left it.
    const after = moveOutOfSeries(draft, step.id, editor.nextId);
    const left = seriesIn(after).find(({ id }) => id === series.id) ?? series;
    editor.changeUndoably((current) => moveOutOfSeries(current, step.id, editor.nextId), {
      done: {
        key: "modules.training.routines.editor.done.movedOut",
        values: { name, place: stepName(after, left) },
      },
      stepId: step.id,
    });
    editor.focusNext(step.id);
  };
  const remove = () => {
    const beside = besideStep(draft, step.id);
    const at = beside.findIndex(({ id }) => id === step.id);
    editor.changeUndoably((current) => removeStep(current, step.id), {
      done: { key: "modules.training.routines.editor.done.removed", values: { name } },
    });
    const next = beside[at + 1] ?? beside[at - 1] ?? series;
    editor.focusNext(next?.id ?? ADD_EXERCISE);
  };
  return (
    <>
      <ActionMenu
        ref={button}
        label={
          step.kind === StepKind.Series
            ? {
                key: "modules.training.routines.editor.actionsFor.series",
                values: { number: numberOf(draft.steps, step) },
              }
            : { key: "modules.training.routines.editor.actionsFor", values: { name } }
        }
        items={[
          ...offered(
            onAddNote !== undefined,
            { key: "modules.training.routines.editor.addNote" },
            () => onAddNote?.(),
            { movesFocus: true },
          ),
          ...(step.kind === StepKind.Series
            ? recoveryNoteItem(editor, step.id, step.recovery)
            : []),
          ...(step.kind === StepKind.Exercise ? effortItems(editor, step) : []),
          ...offered(
            canMoveStep(draft, step.id, -1),
            { key: "modules.training.routines.editor.moveUp" },
            () => move(-1, "movedUp"),
          ),
          ...offered(
            canMoveStep(draft, step.id, 1),
            { key: "modules.training.routines.editor.moveDown" },
            () => move(1, "movedDown"),
          ),
          ...offered(
            canMoveOut(draft, step.id),
            { key: "modules.training.routines.editor.moveOut" },
            lostOut > 0 ? () => setAsking(true) : moveOut,
            { movesFocus: true },
          ),
          ...(canMoveIn
            ? [
                {
                  label: {
                    key: "modules.training.routines.editor.moveInto",
                  } satisfies TrainingText,
                  onSelect: () => {
                    // The dialog gives focus back to what has it as it opens.
                    button.current?.focus();
                    setMoving(true);
                  },
                  movesFocus: true,
                },
              ]
            : []),
          ...offered(
            canAddAfter(draft, step.id),
            { key: "modules.training.routines.editor.addAfter" },
            () => editor.addAfter(step.id),
            { movesFocus: true },
          ),
          ...offered(
            canDuplicate(draft, step),
            { key: "modules.training.routines.editor.duplicate" },
            () => editor.duplicate(step),
          ),
          ...offered(
            true,
            {
              key:
                step.kind === StepKind.Series
                  ? "modules.training.routines.editor.removeSeries"
                  : "modules.training.routines.editor.remove",
            },
            remove,
            { destructive: true, movesFocus: true },
          ),
        ]}
      />
      {isMoving && step.kind !== StepKind.Series && (
        <MoveIntoDialog step={step} onClose={() => setMoving(false)} />
      )}
      {series !== undefined && (
        <ConfirmDialog
          open={isAsking}
          onOpenChange={setAsking}
          returnFocusTo={button}
          title={
            {
              key: "modules.training.routines.editor.moveOut.title",
              values: { name, place: stepName(draft, series) },
            } satisfies TrainingText
          }
          description={
            {
              key: "modules.training.routines.editor.moveOut.rounds",
              values: { count: lostOut, most: String(SETS_MAX) },
            } satisfies TrainingText
          }
          confirmLabel={
            { key: "modules.training.routines.editor.moveInto.move" } satisfies TrainingText
          }
          onConfirm={moveOut}
        />
      )}
    </>
  );
}

const numberOf = (steps: readonly DraftStep[], { id }: DraftSeries) =>
  String(
    stepNumber(
      steps,
      steps.findIndex((step) => step.id === id),
    ),
  );

/** What can be done to sets or rounds edited together that the step has no button for. */
function effortItems(editor: Editor, step: DraftExercise): ActionMenuItem[] {
  const [first] = step.sets;
  if (!first || editor.openSteps.has(step.id) || areSetsOwn(step, editor.draft.unusable)) return [];
  const isRounds = isInSeries(editor.draft, step);
  const goBy = goByOf(editor, step);
  const between = recoveryBetweenSets(step);
  return [
    ...(!isRounds && step.sets.length > 1 && between !== "varies"
      ? recoveryNoteItem(editor, first.id, between)
      : []),
    ...(goBy === null || goBy.isEmpty
      ? []
      : offered(
          true,
          { key: `modules.training.routines.editor.aimAt.${goBy.other}` },
          () => {
            aimAt(editor, { step, set: first, every: true }, goBy.other);
            editor.focusNext(targetFieldName(first.id, FIELD_OF[goBy.other]));
          },
          { movesFocus: true },
        )),
    // A step outside a series has the choice beside its sets.
    ...(isRounds && goBy === null ? aimItems(editor, { step, set: first, every: true }) : []),
    ...offered(
      isRounds && step.sets.length > 1 && canVaryRounds(editor.draft, step.id),
      { key: "modules.training.routines.editor.editRounds" },
      () => editRounds(editor, step),
      { movesFocus: true },
    ),
    ...offered(
      !isRounds && isOneEffort(step),
      { key: "modules.training.routines.editor.customize" },
      () => customizeSets(editor, step),
      { movesFocus: true },
    ),
  ];
}
