import { paceDisplay } from "@wellkin/core";
import type { ActionMenuItem } from "@wellkin/core/web";
import { distanceDisplay } from "../../../routine/distance-display.ts";
import { NOTE_MAX, SetKind } from "../../../routine/routine-document.ts";
import { numberedSets, recoveryAfter, same } from "../../../routine/set-summary.ts";
import type { TargetField } from "../../../routine/targets.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { loadDisplay } from "../target-text.ts";
import type { DraftExercise, DraftSet } from "./draft-steps.ts";
import { contextOf, type Editor, isInSeries, useEditor } from "./editor-context.ts";
import { inStep } from "./editor-state.ts";
import { offered } from "./offered.ts";
import { canAddSet } from "./routine-room.ts";
import { sameAsFirst } from "./series-operations.ts";
import { Aim, aimsFor, FIELD_OF } from "./set-aim.ts";
import { canMoveSet, makeWarmUp, moveSet, noteSet, removeSet } from "./set-operations.ts";
import { type NumberedSet, setName } from "./set-text.ts";
import { duplicateSetOf } from "./step-operations.ts";
import { isNoteShown, recoveryNoteItem } from "./step-notes.ts";
import { aimAt, setAim, shownFields, TARGET_LABEL } from "./target-fields.tsx";
import { noteField, recoveryNoteField } from "./unusable-text.ts";

// The sets of an open step, one by one, as both its table and its list on a phone show them.

/** A column of the sets: what each aims at, or a target beside it. */
export type SetColumn = { kind: "aim" } | { kind: "field"; field: TargetField };

export interface SetRow extends NumberedSet {
  set: DraftSet;
  aim: Aim | null;
  /** The targets it has a field for: none for its reps in reserve once it is to failure. */
  fields: readonly TargetField[];
  isLast: boolean;
  /** The first working set after warm-up sets, set apart from them. */
  isAfterWarmUps: boolean;
  isNoteOpen: boolean;
  isRecoveryNoteShown: boolean;
  menu: ActionMenuItem[];
}

/** The step's sets, the columns they fill, and what heads the first of those. */
export interface SetRows {
  rows: SetRow[];
  columns: SetColumn[];
  /** Reps or Time when every set aims at it, Target when they differ. */
  aimHeading: TrainingText;
  /** The target every set aims at, or null when they differ. */
  aimField: TargetField | null;
  isMixed: boolean;
  hasTimes: boolean;
  /** Whether each but the last is followed by a recovery of its own: a series' rounds are not. */
  hasRecovery: boolean;
  /** What heads the sets' names: Set or Round. */
  nameHeading: TrainingText;
  noteMax: number;
  toggleNote: (setId: string) => void;
  changeNote: (setId: string, note: string) => void;
}

/** Fields with a column beside the aim's wherever the exercise records them. */
const BESIDE = ["load", "assistance", "setting", "reps-in-reserve"] as const;
/** Fields with one only where a set has them beside what it aims at. */
const SOMETIMES = ["hold", "distance", "duration", "pace"] as const;

function columnsOf({ meaning }: DraftExercise, rows: readonly Pick<SetRow, "aim" | "fields">[]) {
  const recorded: readonly string[] = meaning.performanceFields;
  const isBeside = (field: TargetField) =>
    rows.some(({ aim, fields }) => fields.includes(field) && fieldOfAim(aim) !== field);
  const fields: TargetField[] = [
    ...SOMETIMES.filter(isBeside),
    ...BESIDE.filter((field) => recorded.includes(field)),
  ];
  return [
    ...(aimsFor(recorded).length > 0 ? [{ kind: "aim" } as const] : []),
    ...fields.map((field) => ({ kind: "field", field }) as const),
  ];
}

/** The target `row` has a field for in `column`, or null where it has none. */
export function fieldIn({ aim, fields }: SetRow, column: SetColumn): TargetField | null {
  const aimed = fieldOfAim(aim);
  if (column.kind === "aim") return aimed;
  // What a set aims at is in the first column, whatever other sets have it beside.
  return column.field !== aimed && fields.includes(column.field) ? column.field : null;
}

/** The target that says how much of `aim`; none for one to failure. */
const fieldOfAim = (aim: Aim | null): TargetField | null =>
  aim === null || aim === Aim.ToFailure ? null : FIELD_OF[aim];

export function useSetRows(
  step: DraftExercise,
  openNotes: ReadonlySet<string>,
  onNoteOpen: (setId: string, open: boolean) => void,
): SetRows {
  const say = useTrainingText();
  const editor = useEditor();
  const headingOf = useColumnHeading(step);
  const isRound = isInSeries(editor.draft, step);
  const lastWarmUp = step.sets.findLastIndex(({ kind }) => kind === SetKind.WarmUp);
  const rows = numberedSets(step).map(({ set, number }, index): SetRow => {
    const named = { kind: set.kind, number, isRound };
    // There is none after the last set, and in a series only between the rounds.
    const hasRecovery = !isRound && index < step.sets.length - 1;
    const recovery = recoveryAfter(step, index);
    const recoveryNote = recoveryNoteField(set.id);
    return {
      ...named,
      set,
      aim: setAim(editor, step, set),
      fields: shownFields(editor, step, set),
      isLast: index === step.sets.length - 1,
      isAfterWarmUps: lastWarmUp >= 0 && index === lastWarmUp + 1,
      isNoteOpen: openNotes.has(set.id),
      isRecoveryNoteShown: hasRecovery && isNoteShown(editor, recoveryNote, recovery?.note),
      menu: (isRound ? roundMenuOf : menuOf)(editor, step, set, {
        name: say(setName(named)),
        isNoteOpen: openNotes.has(set.id),
        hasRecovery,
        onAddNote: () => {
          onNoteOpen(set.id, true);
          editor.focusNext(noteField(set.id));
        },
      }),
    };
  });
  const aims = new Set(rows.map(({ aim }) => aim).filter((aim) => aim !== Aim.ToFailure));
  const [only] = aims;
  const isMixed = aims.size !== 1;
  return {
    rows,
    columns: columnsOf(step, rows),
    aimHeading:
      isMixed || only === null || only === undefined
        ? { key: "modules.training.routines.editor.target" }
        : only === Aim.Time
          ? TARGET_LABEL.hold
          : headingOf(FIELD_OF[only]),
    aimField: isMixed ? null : fieldOfAim(only ?? null),
    isMixed,
    hasTimes: rows.some(({ fields }) => fields.some(isTime)),
    hasRecovery: !isRound && rows.length > 1,
    nameHeading: {
      key: isRound ? "modules.training.routines.editor.round" : "modules.training.routines.set",
    },
    noteMax: NOTE_MAX,
    toggleNote: (setId) => onNoteOpen(setId, !openNotes.has(setId)),
    changeNote: (setId, note) => {
      // Emptied, it stays open to be written again.
      onNoteOpen(setId, true);
      editor.change(inStep(step.id, (current) => noteSet(current, setId, note)));
    },
  };
}

/**
 * The other things a set, or with `every` all of its step's, can aim at. One to failure has the
 * choice beside it instead.
 */
export function aimItems(
  editor: Editor,
  { step, set, every }: { step: DraftExercise; set: DraftSet; every?: boolean },
): ActionMenuItem[] {
  const aim = setAim(editor, step, set);
  if (aim === null || aim === Aim.ToFailure) return [];
  return aimsFor(step.meaning.performanceFields)
    .filter((other) => other !== aim)
    .flatMap((other) =>
      offered(true, { key: `modules.training.routines.editor.aimAt.${other}` }, () =>
        aimAt(editor, { step, set, every }, other),
      ),
    );
}

interface MenuContext {
  /** The set or round, as the message after a change names it. */
  name: string;
  isNoteOpen: boolean;
  hasRecovery: boolean;
  onAddNote: () => void;
}

/** What can be done to one round of an exercise in a series. */
function roundMenuOf(
  editor: Editor,
  step: DraftExercise,
  set: DraftSet,
  { name }: Pick<MenuContext, "name">,
): ActionMenuItem[] {
  const [first] = step.sets;
  const text = editor.draft.unusable;
  const isTyped = Object.keys(text).some((field) => field.startsWith(`${set.id}.`));
  const isOffered =
    first !== undefined && set.id !== first.id && (isTyped || !same(set.targets, first.targets));
  return [
    ...aimItems(editor, { step, set }),
    ...offered(isOffered, { key: "modules.training.routines.editor.sameAsFirst" }, () =>
      editor.changeUndoably(sameAsFirst(step.id, set.id), {
        done: { key: "modules.training.routines.editor.done.sameAsFirst", values: { name } },
      }),
    ),
  ];
}

/** What can be done to one set. */
function menuOf(
  editor: Editor,
  step: DraftExercise,
  set: DraftSet,
  { name, isNoteOpen, hasRecovery, onAddNote }: MenuContext,
): ActionMenuItem[] {
  type Done = "duplicated" | "movedUp" | "movedDown" | "warmUp" | "removed";
  const said = (done: Done) => ({
    done: { key: `modules.training.routines.editor.done.${done}`, values: { name } } as const,
  });
  const undoably = (change: (current: DraftExercise) => DraftExercise, done: Done) =>
    editor.changeUndoably(inStep(step.id, change), said(done));
  return [
    ...offered(
      set.note === null && !isNoteOpen,
      { key: "modules.training.routines.editor.addNote" },
      onAddNote,
      { movesFocus: true },
    ),
    ...(hasRecovery
      ? recoveryNoteItem(editor, set.id, recoveryAfter(step, step.sets.indexOf(set)))
      : []),
    ...aimItems(editor, { step, set }),
    ...offered(
      set.kind === SetKind.Working,
      { key: "modules.training.routines.editor.makeWarmUp" },
      () => undoably((current) => makeWarmUp(current, set.id), "warmUp"),
    ),
    ...offered(
      canMoveSet(step, set.id, -1),
      { key: "modules.training.routines.editor.moveUp" },
      () => undoably((current) => moveSet(current, set.id, -1), "movedUp"),
    ),
    ...offered(
      canMoveSet(step, set.id, 1),
      { key: "modules.training.routines.editor.moveDown" },
      () => undoably((current) => moveSet(current, set.id, 1), "movedDown"),
    ),
    ...offered(
      canAddSet(editor.draft, step),
      { key: "modules.training.routines.editor.duplicate" },
      () =>
        editor.changeUndoably(duplicateSetOf(step.id, set.id, editor.nextId), said("duplicated")),
    ),
    ...offered(
      step.sets.length > 1,
      { key: "modules.training.routines.editor.removeSet" },
      () => {
        undoably((current) => removeSet(current, set.id), "removed");
        editor.focusNext(step.id);
      },
      { destructive: true, movesFocus: true },
    ),
  ];
}

/** The targets shown as a time, which need the most room. */
const TIMES: readonly TargetField[] = ["hold", "duration", "pace"];
export const isTime = (field: TargetField | null) => field !== null && TIMES.includes(field);

const COLUMN = {
  repetitions: { key: "modules.training.routines.column.repetitions" },
  setting: { key: "modules.training.routines.column.setting" },
  hold: { key: "modules.training.routines.column.hold" },
  duration: { key: "modules.training.routines.column.duration" },
  "reps-in-reserve": { key: "modules.training.routines.column.reps-in-reserve" },
} as const satisfies Partial<Record<TargetField, TrainingText>>;

/** The heading of a target's column, whose unit is said once, there. */
export function useColumnHeading(step: DraftExercise): (field: TargetField) => TrainingText {
  const context = contextOf(useEditor(), step);
  return (field) => {
    if (field === "load" || field === "assistance") {
      const unit = loadDisplay(context.unitSystem).symbol;
      return { key: `modules.training.routines.column.${field}`, values: { unit } };
    }
    if (field === "distance") {
      const unit = distanceDisplay(context, context).symbol;
      return { key: "modules.training.routines.editor.distanceHeading", values: { unit } };
    }
    if (field === "pace") {
      const { value, unit } = paceDisplay(context.paceBasis, context.unitSystem).distance;
      return {
        key: "modules.training.routines.editor.paceHeading",
        values: { distance: value === 1 ? unit : `${value} ${unit}` },
      };
    }
    return COLUMN[field];
  };
}
