import { FieldLook, UnitPosition } from "@wellkin/core/web";
import { recoveryBetweenSets } from "../../../routine/set-summary.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { DraftField } from "./draft-field.tsx";
import type { DraftExercise } from "./draft-steps.ts";
import { useEditor } from "./editor-context.ts";
import { inStep } from "./editor-state.ts";
import { GoBy } from "./go-by.tsx";
import { RecoveryField } from "./recovery-field.tsx";
import { onlyGoesBy } from "./set-aim.ts";
import { resize, setSharedRecovery } from "./set-operations.ts";
import { SharedEstimate, SharedTargets } from "./shared-targets.tsx";
import { AimSelect } from "./target-fields.tsx";
import { setsEntry } from "./target-entry.ts";
import { keepText, setsField } from "./unusable-text.ts";

/** Whether `step` is one effort by distance or duration, as cardio is until it is given more sets. */
export const isOneEffort = ({ sets, meaning }: DraftExercise): boolean =>
  sets.length === 1 && onlyGoesBy(meaning.performanceFields);

/**
 * Sets that are all the same, edited together: how many, what each aims at, and the recovery.
 * One effort has only its targets, each under its label.
 */
export function SharedSets({ step }: { step: DraftExercise }) {
  const say = useTrainingText();
  const editor = useEditor();
  const [first] = step.sets;
  if (first === undefined) return null;
  const name = setsField(step);
  const count = step.sets.length;
  const isEffort = isOneEffort(step);
  const recovery = recoveryBetweenSets(step);
  return (
    <GoBy step={step}>
      <div className={`flex flex-wrap items-start gap-y-2 ${isEffort ? "gap-x-4" : "gap-x-3"}`}>
        {!isEffort && (
          <>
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
            {!onlyGoesBy(step.meaning.performanceFields) && (
              <AimSelect
                step={step}
                set={first}
                every
                label={{ key: "modules.training.routines.editor.aim" }}
              />
            )}
          </>
        )}
        <SharedTargets step={step} set={first} labelled={isEffort} />
      </div>
      <SharedEstimate step={step} set={first} tone="muted" />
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
    </GoBy>
  );
}
