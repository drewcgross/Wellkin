import { offered } from "./offered.ts";
import type { ActionMenuItem } from "@wellkin/core/web";
import { NOTE_MAX, SETS_MAX, SetKind } from "../../../routine/routine-document.ts";
import { numberedSets } from "../../../routine/set-summary.ts";
import type { TargetField } from "../../../routine/targets.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { loadDisplay } from "../target-text.ts";
import type { DraftExercise, DraftSet } from "./draft-steps.ts";
import { type Editor, useEditor } from "./editor-context.ts";
import { inStep } from "./editor-state.ts";
import { Aim, aimOf, aimsFor, fieldsFor, READ_ONLY_FIELDS } from "./set-aim.ts";
import {
  canMoveSet,
  duplicateSet,
  makeWarmUp,
  moveSet,
  noteSet,
  removeSet,
} from "./set-operations.ts";
import { type NumberedSet, setName } from "./set-text.ts";
import { aimAt, type EditedField } from "./target-fields.tsx";
import { chosenAim, noteField } from "./unusable-text.ts";

// The sets of an open step, one by one, as both its table and its list on a phone show them.

/** A column of the sets: what each aims at, a target beside it, or one shown as it reads. */
export type SetColumn =
  | { kind: "aim" }
  | { kind: "field"; field: EditedField }
  | { kind: "read"; field: (typeof READ_ONLY_FIELDS)[number] };

export interface SetRow extends NumberedSet {
  set: DraftSet;
  aim: Aim | null;
  isLast: boolean;
  /** The first working set after warm-up sets, set apart from them. */
  isAfterWarmUps: boolean;
  isNoteOpen: boolean;
  menu: ActionMenuItem[];
}

/** The step's sets, the columns they fill, and what heads the first of those. */
export interface SetRows {
  rows: SetRow[];
  columns: SetColumn[];
  /** Reps or Time when every set aims at it, Target when they differ. */
  aimHeading: TrainingText;
  isMixed: boolean;
  hasTimes: boolean;
  noteMax: number;
  toggleNote: (setId: string) => void;
  changeNote: (setId: string, note: string) => void;
}

/** Fields shown in a column of their own, besides the one a set aims at. */
const BESIDE = ["load", "assistance", "setting", "reps-in-reserve"] as const;

function columnsOf({ sets, meaning }: DraftExercise, rows: readonly { aim: Aim | null }[]) {
  const recorded: readonly string[] = meaning.performanceFields;
  const states = (field: TargetField) => sets.some(({ targets }) => targets[field] !== undefined);
  const columns: SetColumn[] = aimsFor(recorded).length > 0 ? [{ kind: "aim" }] : [];
  // Repetitions each held for a time take both.
  const isHeldRep = sets.some(
    ({ targets }, index) => rows[index]?.aim === Aim.Reps && targets.hold !== undefined,
  );
  if (isHeldRep) columns.push({ kind: "field", field: "hold" });
  return [
    ...columns,
    ...READ_ONLY_FIELDS.filter(states).map((field) => ({ kind: "read", field }) as const),
    ...BESIDE.filter((field) => recorded.includes(field)).map(
      (field) => ({ kind: "field", field }) as const,
    ),
  ];
}

const HEADING = {
  [Aim.Reps]: { key: "modules.training.routines.column.repetitions" },
  [Aim.Time]: { key: "modules.training.routines.editor.time" },
} as const satisfies Record<Exclude<Aim, "to_failure">, TrainingText>;

/** Whether `row` has a field in `column`: none for its reps in reserve once it is to failure. */
export const hasField = (row: SetRow, recorded: readonly string[], field: EditedField): boolean =>
  fieldsFor(row.set, recorded, row.aim ?? undefined).includes(field);

export function useSetRows(
  step: DraftExercise,
  openNotes: ReadonlySet<string>,
  onNoteOpen: (setId: string, open: boolean) => void,
): SetRows {
  const say = useTrainingText();
  const editor = useEditor();
  const { performanceFields } = step.meaning;
  const lastWarmUp = step.sets.findLastIndex(({ kind }) => kind === SetKind.WarmUp);
  const rows = numberedSets(step).map(({ set, number }, index): SetRow => {
    const named = { kind: set.kind, number };
    return {
      ...named,
      set,
      aim: aimOf(set, performanceFields, chosenAim(step, set, editor.draft.aims)),
      isLast: index === step.sets.length - 1,
      isAfterWarmUps: lastWarmUp >= 0 && index === lastWarmUp + 1,
      isNoteOpen: openNotes.has(set.id),
      menu: menuOf(editor, step, set, {
        name: say(setName(named)),
        isNoteOpen: openNotes.has(set.id),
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
        : HEADING[only],
    isMixed,
    hasTimes: aims.has(Aim.Time),
    noteMax: NOTE_MAX,
    toggleNote: (setId) => onNoteOpen(setId, !openNotes.has(setId)),
    changeNote: (setId, note) => {
      // Emptied, it stays open to be written again.
      onNoteOpen(setId, true);
      editor.change(inStep(step.id, (current) => noteSet(current, setId, note)));
    },
  };
}

/** What can be done to one set. */
function menuOf(
  editor: Editor,
  step: DraftExercise,
  set: DraftSet,
  { name, isNoteOpen, onAddNote }: { name: string; isNoteOpen: boolean; onAddNote: () => void },
): ActionMenuItem[] {
  const { performanceFields } = step.meaning;
  const aim = aimOf(set, performanceFields, chosenAim(step, set, editor.draft.aims));
  const undoably = (
    change: (current: DraftExercise) => DraftExercise,
    done: "added" | "duplicated" | "movedUp" | "movedDown" | "warmUp" | "removed",
  ) =>
    editor.changeUndoably(inStep(step.id, change), {
      done: { key: `modules.training.routines.editor.done.${done}`, values: { name } },
    });
  return [
    ...offered(
      set.note === null && !isNoteOpen,
      { key: "modules.training.routines.editor.addNote" },
      onAddNote,
      { movesFocus: true },
    ),
    // A set to failure has the choice in its row instead.
    ...(aim === null || aim === Aim.ToFailure
      ? []
      : aimsFor(performanceFields)
          .filter((other) => other !== aim)
          .flatMap((other) =>
            offered(true, { key: `modules.training.routines.editor.aimAt.${other}` }, () =>
              aimAt(editor, { step, set }, other),
            ),
          )),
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
      step.sets.length < SETS_MAX,
      { key: "modules.training.routines.editor.duplicate" },
      () => undoably((current) => duplicateSet(current, set.id, editor.nextId), "duplicated"),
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

/** The heading of a column beside the aim's, whose unit is said once, there. */
export function useColumnHeading(): (column: Exclude<SetColumn, { kind: "aim" }>) => TrainingText {
  const { view } = useEditor();
  const unit = loadDisplay(view.unitSystem).symbol;
  return ({ field }): TrainingText => {
    if (field === "load" || field === "assistance") {
      return { key: `modules.training.routines.column.${field}`, values: { unit } };
    }
    return { key: `modules.training.routines.column.${field}` };
  };
}
