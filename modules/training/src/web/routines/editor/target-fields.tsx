import { CANONICAL_PACE_UNIT, paceDisplay, type PaceRange } from "@wellkin/core";
import {
  FieldLook,
  type FormFieldProps,
  formatPace,
  PaceField,
  Select,
  TimeField,
  TimeKind,
} from "@wellkin/core/web";
import { useId } from "react";
import { ActivityKind } from "../../../routine/activity-kind.ts";
import { PACE_LIMITS, TIME_LIMITS } from "../../../routine/routine-rules.ts";
import type { TargetField } from "../../../routine/targets.ts";
import { HOUR_MS, performanceFieldOf } from "../../../vocabulary/performance-fields.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { type TargetContext, targetCell } from "../target-text.ts";
import { DraftField } from "./draft-field.tsx";
import type { DraftExercise, DraftSet, DraftTargets } from "./draft-steps.ts";
import { contextOf, type Editor, isInSeries, useEditor } from "./editor-context.ts";
import { inStep } from "./editor-state.ts";
import { Aim, aimOf, aimsFor, fieldsFor, withAim } from "./set-aim.ts";
import { changeTargets, withTarget } from "./set-operations.ts";
import {
  paceTargetOf,
  paceValueOf,
  targetEntry,
  timeTargetOf,
  timeValueOf,
  type TypedField,
} from "./target-entry.ts";
import { aimField, chosenAim, keepText, targetFieldName } from "./unusable-text.ts";

// The controls for what a set aims at: one target's field, and the choice of aim. Each edits one
// set, or with `every` all of its step's sets together, standing for the first.

interface SetControl {
  step: DraftExercise;
  set: DraftSet;
  every?: boolean | undefined;
}

/** The targets whose field takes a time. */
type TimedField = "hold" | "duration";

export const TARGET_LABEL = {
  repetitions: { key: "modules.training.routines.column.repetitions" },
  hold: { key: "modules.training.routines.editor.time" },
  distance: { key: "modules.training.routines.column.distance" },
  duration: { key: "modules.training.routines.column.duration" },
  pace: { key: "modules.training.routines.column.pace" },
  load: { key: "modules.training.routines.editor.loadHeading" },
  assistance: { key: "modules.training.routines.editor.assistanceHeading" },
  setting: { key: "modules.training.routines.column.setting" },
  "reps-in-reserve": { key: "modules.training.routines.column.reps-in-reserve" },
} as const satisfies Record<TargetField, TrainingText>;

/** What a bare number means: seconds for a hold; cardio is short in a series, minutes outside one. */
const timeKindOf = (field: TimedField, inSeries: boolean): TimeKind =>
  field === "hold" ? TimeKind.Seconds : inSeries ? TimeKind.Recovery : TimeKind.Minutes;

/** What `set` aims at, by its targets or else by what the user last chose. */
export const setAim = (editor: Editor, step: DraftExercise, set: DraftSet): Aim | null =>
  aimOf(set, step.meaning.performanceFields, chosenAim(step, set, editor.draft.aims));

/**
 * The fields `set` shows. A carry is a distance too, but nobody walks one to a pace: a strength
 * exercise shows one only where it is stated.
 */
export const shownFields = (editor: Editor, step: DraftExercise, set: DraftSet): TargetField[] =>
  fieldsFor(set, step.meaning.performanceFields, chosenAim(step, set, editor.draft.aims)).filter(
    (field) =>
      field !== "pace" ||
      set.targets.pace !== undefined ||
      editor.view.exerciseOf(step.exerciseId)?.activityKind !== ActivityKind.Strength,
  );

/** Applies `change` to the set's targets, and forgets text its field couldn't use. */
const applyTo = (
  editor: Editor,
  { step, set, every }: SetControl,
  field: TargetField,
  change: (targets: DraftTargets) => DraftTargets,
) =>
  editor.change((draft) =>
    keepText(
      inStep(step.id, (current) => changeTargets(current, every ? null : set.id, change))(draft),
      targetFieldName(set.id, field),
      null,
    ),
  );

type TargetFieldProps = SetControl & {
  field: TargetField;
  label: TrainingText;
  /** The characters a typed value has room for; a time always has room for the longest. */
  chars?: number | "value" | undefined;
} & Pick<FormFieldProps, "look" | "labelHidden" | "unitPosition" | "unitInLabel" | "className"> & {
    /** The unit of a typed value; a pace says its own. */
    unit?: string | undefined;
  };

/** One target of a set, in the user's units. */
export function TargetFieldControl({
  field,
  chars,
  unit,
  unitPosition,
  step,
  set,
  every,
  label,
  labelHidden = true,
  ...shared
}: TargetFieldProps) {
  const editor = useEditor();
  const control = { step, set, every };
  const context = contextOf(editor, step);
  const name = targetFieldName(set.id, field);
  const invalidText = editor.draft.unusable[name];
  const isBroken = editor.broken.has(name);
  const timed = {
    ...shared,
    unitPosition,
    name,
    label,
    labelHidden,
    defaultInvalidText: invalidText,
    onInvalidChange: (text: string | null) => editor.change((draft) => keepText(draft, name, text)),
  };
  if (field === "pace") {
    const { paceBasis, unitSystem } = context;
    return (
      <PaceField
        {...timed}
        key={`${editor.generation}`}
        basis={paceBasis}
        unitSystem={unitSystem}
        value={paceValueOf(set.targets.pace)}
        onChange={(pace) =>
          applyTo(editor, control, field, (targets) =>
            withTarget(targets, "pace", paceTargetOf(pace)),
          )
        }
        error={isBroken ? notAPace(context) : undefined}
      />
    );
  }
  if (field === "hold" || field === "duration") {
    return (
      <TimeField
        {...timed}
        key={`${editor.generation}`}
        kind={timeKindOf(field, isInSeries(editor.draft, step))}
        value={timeValueOf(set.targets[field])}
        onChange={(time) =>
          applyTo(editor, control, field, (targets) =>
            withTarget(targets, field, timeTargetOf(time)),
          )
        }
        error={isBroken ? tooLongATime(longest(field)) : undefined}
      />
    );
  }
  const entry = targetEntry(field, context);
  const shown = plain(targetCell(set.targets, field, context));
  return (
    <DraftField
      {...shared}
      unit={unit}
      unitPosition={unitPosition}
      chars={chars}
      leastChars={LEAST_CHARS[field]}
      name={name}
      label={label}
      labelHidden={labelHidden}
      inputMode={INPUT_MODE[field]}
      placeholder={field === "setting" ? undefined : "–"}
      shown={field === "distance" ? withoutUnit(shown, entry.unit) : shown}
      invalidText={invalidText}
      read={entry.read}
      onValue={(change) => applyTo(editor, control, field, change)}
      onUnusable={(typed) => editor.change((draft) => keepText(draft, name, typed))}
    />
  );
}

/** Room for a usual value in a field that is empty. */
const LEAST_CHARS = {
  repetitions: 2,
  distance: 3,
  load: 4,
  assistance: 4,
  setting: 2,
  "reps-in-reserve": 2,
} as const satisfies Record<TypedField, number>;

const INPUT_MODE = {
  repetitions: "text",
  distance: "decimal",
  load: "decimal",
  assistance: "decimal",
  setting: "text",
  "reps-in-reserve": "text",
} as const satisfies Record<TypedField, FormFieldProps["inputMode"]>;

/** Text to type over, without the marks that keep it on one line. */
const plain = (text: string | null) =>
  (text ?? "").replaceAll("\u2060", "").replaceAll("\u00a0", " ");

const withoutUnit = (text: string, unit = "") =>
  text.endsWith(unit) ? text.slice(0, text.length - unit.length).trim() : text;

/** The longest a time target may be, in hours. */
function longest(field: TimedField) {
  const found = performanceFieldOf(field);
  if (found === undefined || !("limits" in found)) throw new Error(`${field} has limits`);
  return found.limits.max / HOUR_MS;
}

/** Says the fastest and slowest a pace may be, in the unit it is shown in. */
const notAPace = ({ paceBasis, unitSystem, text }: TargetContext): TrainingText => {
  const { min, max } = PACE_LIMITS;
  const pace: PaceRange = {
    low: { value: min, unit: CANONICAL_PACE_UNIT },
    high: { value: max, unit: CANONICAL_PACE_UNIT },
  };
  return {
    key: "modules.training.routines.editor.invalid.pace",
    values: { limits: formatPace(pace, paceDisplay(paceBasis, unitSystem), text) },
  };
};

/** The longest a rest, recovery, warm-up or cooldown may be. */
export const LONGEST_HOURS = TIME_LIMITS.max / HOUR_MS;

/** Says the longest a time may be, in hours. */
export const tooLongATime = (hours: number): TrainingText => ({
  key: "modules.training.routines.editor.invalid.time",
  values: { max: String(hours) },
});

/** Characters in the longest choice, To failure. */
const LONGEST = 10;

const isAim = (value: string): value is Aim => Object.values<string>(Aim).includes(value);

/** Aims a set, or all of them, at `aim`. */
export function aimAt(editor: Editor, { step, set, every }: SetControl, aim: Aim) {
  const { performanceFields } = step.meaning;
  const change = inStep(step.id, (current) =>
    changeTargets(current, every ? null : set.id, (targets) =>
      withAim(targets, aim, performanceFields),
    ),
  );
  const chosen = every ? [step.id, ...step.sets.map(({ id }) => id)] : [set.id];
  editor.change((draft) => ({
    ...change(draft),
    aims: { ...draft.aims, ...Object.fromEntries(chosen.map((id) => [id, aim])) },
  }));
}

/** The choice of what a set aims at, among what its exercise records. */
export function AimSelect({
  step,
  set,
  every,
  label,
  look = FieldLook.Outlined,
}: SetControl & { label: TrainingText; look?: FieldLook }) {
  const say = useTrainingText();
  const editor = useEditor();
  const id = useId();
  const { performanceFields } = step.meaning;
  const aim = setAim(editor, step, set);
  if (aim === null) return null;
  const outlined = look === FieldLook.Outlined;
  return (
    <div
      className="max-w-full shrink-0"
      style={outlined ? { width: "calc(10ch + 56px)" } : undefined}
    >
      <label htmlFor={id} className="sr-only">
        {say(label)}
      </label>
      <Select
        id={id}
        name={aimField(set.id)}
        look={look}
        chars={outlined ? undefined : LONGEST}
        value={aim}
        onChange={({ target }) => {
          if (isAim(target.value)) aimAt(editor, { step, set, every }, target.value);
        }}
      >
        {aimsFor(performanceFields).map((option) => (
          <option key={option} value={option}>
            {say({ key: `modules.training.routines.editor.aim.${option}` })}
          </option>
        ))}
      </Select>
    </div>
  );
}
