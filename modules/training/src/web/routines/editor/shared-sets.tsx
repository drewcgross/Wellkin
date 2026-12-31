import { FieldLook, UnitPosition } from "@wellkin/core/web";
import { recoveryBetweenSets } from "../../../routine/set-summary.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { loadDisplay, targetCell } from "../target-text.ts";
import { DraftField } from "./draft-field.tsx";
import type { DraftExercise } from "./draft-steps.ts";
import { useEditor } from "./editor-context.ts";
import { inStep } from "./editor-state.ts";
import { RecoveryField } from "./recovery-field.tsx";
import { aimOf, fieldsFor, READ_ONLY_FIELDS } from "./set-aim.ts";
import { resize, setSharedRecovery } from "./set-operations.ts";
import { AimSelect, type EditedField, TARGET_LABEL, TargetFieldControl } from "./target-fields.tsx";
import { setsEntry } from "./target-entry.ts";
import { chosenAim, keepText, setsField } from "./unusable-text.ts";

/** Sets that are all the same, edited together: how many, what each aims at, and the recovery. */
export function SharedSets({ step }: { step: DraftExercise }) {
  const say = useTrainingText();
  const editor = useEditor();
  const [first] = step.sets;
  if (first === undefined) return null;
  const { performanceFields } = step.meaning;
  const aim = aimOf(first, performanceFields, chosenAim(step, first, editor.draft.aims));
  const name = setsField(step);
  const count = step.sets.length;
  const context = editor.view.contextOf(step, false);
  const unit = loadDisplay(editor.view.unitSystem).symbol;
  const units: Partial<Record<EditedField, string>> = {
    repetitions: say({ key: "modules.training.routines.editor.repsUnit" }),
    load: unit,
    assistance: say({ key: "modules.training.routines.editor.assistanceUnit", values: { unit } }),
    setting: say({ key: "modules.training.routines.editor.settingUnit" }),
    "reps-in-reserve": say({ key: "modules.training.routines.column.reps-in-reserve" }),
  };
  const recovery = recoveryBetweenSets(step);
  const fixed = READ_ONLY_FIELDS.flatMap(
    (field) => targetCell(first.targets, field, context) ?? [],
  );
  return (
    <>
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <DraftField
          name={name}
          label={{ key: "modules.training.routines.sets" } satisfies TrainingText}
          labelHidden
          unit={say({ key: "modules.training.routines.editor.sets", values: { count } })}
          unitPosition={UnitPosition.Outside}
          unitInLabel={false}
          chars="value"
          inputMode="numeric"
          shown={String(count)}
          invalidText={editor.draft.unusable[name]}
          read={setsEntry.read}
          onValue={(wanted) =>
            editor.change((draft) =>
              keepText(
                inStep(step.id, (current) => resize(current, wanted, editor.nextId))(draft),
                name,
                null,
              ),
            )
          }
          onUnusable={(typed) => editor.change((draft) => keepText(draft, name, typed))}
        />
        <AimSelect
          step={step}
          set={first}
          every
          label={{ key: "modules.training.routines.editor.aim" }}
        />
        {fixed.length > 0 && (
          <span className="flex min-h-11 items-center tabular-nums">{fixed.join(" · ")}</span>
        )}
        {fieldsFor(first, performanceFields, aim ?? undefined).map(
          (field) =>
            isEdited(field) && (
              <TargetFieldControl
                key={field}
                step={step}
                set={first}
                every
                field={field}
                label={
                  field === "hold"
                    ? { key: "modules.training.routines.editor.timePerSet" }
                    : TARGET_LABEL[field]
                }
                chars="value"
                unit={units[field]}
                unitPosition={UnitPosition.Outside}
                unitInLabel={field === "load"}
              />
            ),
        )}
      </div>
      {count > 1 && (
        <RecoveryField
          step={step}
          setId={first.id}
          recovery={recovery === "varies" ? null : recovery}
          onTime={setSharedRecovery}
          label={{ key: "modules.training.routines.editor.recoveryBetween" }}
          look={FieldLook.Inline}
          className={
            // Beside its label where both fit, with what is wrong with it under the field.
            editor.width === "tight"
              ? undefined
              : "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 [&>p]:col-start-2"
          }
        />
      )}
    </>
  );
}

const isEdited = (field: string): field is EditedField => Object.hasOwn(TARGET_LABEL, field);
