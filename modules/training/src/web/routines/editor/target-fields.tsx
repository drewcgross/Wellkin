import { FieldLook, type FormFieldProps, Select, TimeField, TimeKind } from "@wellkin/core/web";
import { useId } from "react";
import { performanceFieldOf } from "../../../vocabulary/performance-fields.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { targetCell } from "../target-text.ts";
import { DraftField } from "./draft-field.tsx";
import type { DraftExercise, DraftSet, DraftTargets } from "./draft-steps.ts";
import { type Editor, useEditor } from "./editor-context.ts";
import { inStep } from "./editor-state.ts";
import { Aim, aimOf, aimsFor, withAim } from "./set-aim.ts";
import { changeTargets, withTarget } from "./set-operations.ts";
import { targetEntry, timeTargetOf, timeValueOf, type TypedField } from "./target-entry.ts";
import { aimField, chosenAim, keepText, targetFieldName } from "./unusable-text.ts";

// The controls for what a set aims at: one target's field, and the choice of aim. Each edits one
// set, or with `every` all of its step's sets together, standing for the first.

interface SetControl {
  step: DraftExercise;
  set: DraftSet;
  every?: boolean | undefined;
}

/** A target's field: `hold` takes a time, the rest are typed. */
export type EditedField = TypedField | "hold";

const HOUR_MS = 3_600_000;

export const TARGET_LABEL = {
  repetitions: { key: "modules.training.routines.column.repetitions" },
  hold: { key: "modules.training.routines.editor.time" },
  load: { key: "modules.training.routines.editor.loadHeading" },
  assistance: { key: "modules.training.routines.editor.assistanceHeading" },
  setting: { key: "modules.training.routines.column.setting" },
  "reps-in-reserve": { key: "modules.training.routines.column.reps-in-reserve" },
} as const satisfies Record<EditedField, TrainingText>;

/** Applies `change` to the set's targets, and forgets text its field couldn't use. */
const applyTo = (
  editor: Editor,
  { step, set, every }: SetControl,
  field: EditedField,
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
  field: EditedField;
  label: TrainingText;
  chars?: number | "value" | undefined;
} & Pick<
    FormFieldProps,
    "look" | "labelHidden" | "unit" | "unitPosition" | "unitInLabel" | "className"
  >;

/** One target of a set, in the user's units. */
export function TargetFieldControl({
  field,
  chars,
  step,
  set,
  every,
  label,
  labelHidden = true,
  ...shared
}: TargetFieldProps) {
  const editor = useEditor();
  const control = { step, set, every };
  const name = targetFieldName(set.id, field);
  const invalidText = editor.draft.unusable[name];
  if (field === "hold") {
    return (
      <TimeField
        {...shared}
        key={`${editor.generation}`}
        name={name}
        label={label}
        labelHidden={labelHidden}
        kind={TimeKind.Seconds}
        value={timeValueOf(set.targets.hold)}
        onChange={(time) =>
          applyTo(editor, control, field, (targets) =>
            withTarget(targets, "hold", timeTargetOf(time)),
          )
        }
        defaultInvalidText={invalidText}
        onInvalidChange={(text) => editor.change((draft) => keepText(draft, name, text))}
        error={editor.broken.has(name) ? tooLongATime(holdLimit()) : undefined}
      />
    );
  }
  const entry = targetEntry(field, editor.view.unitSystem);
  return (
    <DraftField
      {...shared}
      chars={chars}
      name={name}
      label={label}
      labelHidden={labelHidden}
      inputMode={INPUT_MODE[field]}
      placeholder={field === "setting" ? undefined : "–"}
      shown={plain(targetCell(set.targets, field, editor.view.contextOf(step, false)))}
      invalidText={invalidText}
      read={entry.read}
      onValue={(change) => applyTo(editor, control, field, change)}
      onUnusable={(typed) => editor.change((draft) => keepText(draft, name, typed))}
    />
  );
}

const INPUT_MODE = {
  repetitions: "text",
  load: "decimal",
  assistance: "decimal",
  setting: "text",
  "reps-in-reserve": "text",
} as const satisfies Record<TypedField, FormFieldProps["inputMode"]>;

/** Text to type over, without the marks that keep it on one line. */
const plain = (text: string | null) =>
  (text ?? "").replaceAll("\u2060", "").replaceAll("\u00a0", " ");

function holdLimit() {
  const hold = performanceFieldOf("hold");
  if (hold === undefined || !("limits" in hold)) throw new Error("A hold has limits");
  return hold.limits.max / HOUR_MS;
}

/** Says the longest a time may be, in hours. */
export const tooLongATime = (hours: number): TrainingText => ({
  key: "modules.training.routines.editor.invalid.time",
  values: { max: String(hours) },
});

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

/** The choice of what a set aims at: Reps, Time or To failure, as its exercise records them. */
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
  const aim = aimOf(set, performanceFields, chosenAim(step, set, editor.draft.aims));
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
