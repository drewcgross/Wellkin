import { FieldLook, UnitPosition } from "@wellkin/core/web";
import { MessageSquare } from "lucide-react";
import { distanceDisplay } from "../../../routine/distance-display.ts";
import { recoveryAfter } from "../../../routine/set-summary.ts";
import type { TargetField } from "../../../routine/targets.ts";
import { useTrainingText } from "../../training-text.ts";
import { NotStated } from "../step-parts.tsx";
import type { DraftExercise } from "./draft-steps.ts";
import { contextOf, useEditor } from "./editor-context.ts";
import { inStep } from "./editor-state.ts";
import { NoteField, StepNoteField } from "./note-field.tsx";
import { RecoveryField } from "./recovery-field.tsx";
import { Aim } from "./set-aim.ts";
import { changeRecoveryAfter } from "./set-operations.ts";
import {
  fieldIn,
  type SetColumn,
  type SetRow,
  type SetRows,
  useColumnHeading,
} from "./set-rows.ts";
import { noteOnText, recoveryAfterText, recoveryNoteText, setName } from "./set-text.ts";
import { AimSelect, TARGET_LABEL, TargetFieldControl } from "./target-fields.tsx";
import { targetCell } from "../target-text.ts";
import { noteField, recoveryNoteField } from "./unusable-text.ts";

/** The characters a value takes in its field, without the marks that keep a range on one line. */
const charsOf = (cell: string | null) => (cell ?? "").replaceAll("\u2060", "").length;

/** Room for the longest usual value, in characters, where a cell doesn't fill its column. */
const CHARS: Record<TargetField, number | undefined> = {
  repetitions: 4,
  // A time has room for the longest there is.
  hold: undefined,
  duration: undefined,
  pace: undefined,
  distance: 5,
  load: 5,
  assistance: 5,
  setting: 12,
  "reps-in-reserve": 2,
};

/** One value of a set. On a phone (`fills`) its field takes the width of its column. */
export function SetCell({
  step,
  row,
  column,
  sets,
  fills,
}: {
  step: DraftExercise;
  row: SetRow;
  column: SetColumn;
  sets: Pick<SetRows, "isMixed" | "rows">;
  fills: boolean;
}) {
  const say = useTrainingText();
  const editor = useEditor();
  const headingOf = useColumnHeading(step);
  const context = contextOf(editor, step);
  const { set } = row;
  const labelled = (field: string) => ({
    key: "modules.training.routines.editor.ofSet" as const,
    values: { field, set: say(setName(row)) },
  });
  if (column.kind === "aim" && row.aim === Aim.ToFailure) {
    return (
      <AimSelect
        step={step}
        set={set}
        look={FieldLook.Table}
        label={labelled(say({ key: "modules.training.routines.editor.target" }))}
      />
    );
  }
  const field = fieldIn(row, column);
  if (field === null) {
    return (
      <span className="px-1.5">
        <NotStated />
      </span>
    );
  }
  // Among sets that aim at something else, the unit beside a number says what it counts.
  const unit =
    column.kind === "field" || !sets.isMixed
      ? undefined
      : field === "repetitions"
        ? say({ key: "modules.training.routines.editor.repsUnit" })
        : field === "distance"
          ? distanceDisplay(context, context).symbol
          : undefined;
  // Every cell of a column takes the room of its longest value, a range often.
  const room =
    CHARS[field] &&
    Math.max(
      CHARS[field],
      ...sets.rows.map(({ set: { targets } }) => charsOf(targetCell(targets, field, context))),
    );
  const isCounted = field === "repetitions" || field === "hold";
  return (
    <TargetFieldControl
      step={step}
      set={set}
      field={field}
      look={FieldLook.Table}
      chars={fills && unit === undefined ? undefined : room}
      unit={unit}
      unitPosition={unit === undefined ? UnitPosition.None : UnitPosition.Outside}
      unitInLabel={false}
      label={labelled(
        say(column.kind === "aim" && isCounted ? TARGET_LABEL[field] : headingOf(field)),
      )}
    />
  );
}

/** The recovery after a set. */
export function SetRecovery({ step, row }: { step: DraftExercise; row: SetRow }) {
  const index = step.sets.indexOf(row.set);
  return (
    <RecoveryField
      step={step}
      setId={row.set.id}
      recovery={recoveryAfter(step, index)}
      onRecovery={(current, change) => changeRecoveryAfter(current, row.set.id, change)}
      label={recoveryAfterText(row)}
      labelHidden
      look={FieldLook.Table}
    />
  );
}

/** Shows or hides the note on a set that has one. */
export function NoteToggle({ row, onToggle }: { row: SetRow; onToggle: (id: string) => void }) {
  const say = useTrainingText();
  if (row.set.note === null) return null;
  return (
    <button
      type="button"
      aria-label={say(noteOnText(row))}
      aria-expanded={row.isNoteOpen}
      onClick={() => onToggle(row.set.id)}
      className="text-primary hover:bg-bg inline-flex size-11 shrink-0 items-center justify-center rounded-md"
    >
      <MessageSquare aria-hidden className="size-4.5" />
    </button>
  );
}

/** The note on a set, while it is open. */
export function SetNote({ row, sets }: { row: SetRow; sets: SetRows }) {
  const say = useTrainingText();
  return (
    <NoteField
      name={noteField(row.set.id)}
      label={{ key: "modules.training.routines.set.note", values: { set: say(setName(row)) } }}
      value={row.set.note ?? ""}
      max={sets.noteMax}
      onChange={(note) => sets.changeNote(row.set.id, note)}
    />
  );
}

/** The note on the recovery after a set, where `row` shows it. */
export function RecoveryNote({ step, row }: { step: DraftExercise; row: SetRow }) {
  const editor = useEditor();
  const { id } = row.set;
  return (
    <StepNoteField
      name={recoveryNoteField(id)}
      label={recoveryNoteText(row)}
      note={recoveryAfter(step, step.sets.indexOf(row.set))?.note ?? null}
      onChange={(note) =>
        editor.change(inStep(step.id, (current) => changeRecoveryAfter(current, id, { note })))
      }
    />
  );
}
