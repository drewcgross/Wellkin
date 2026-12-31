import { FieldLine, FieldLook } from "@wellkin/core/web";
import { recoveryBetweenSets } from "../../../routine/set-summary.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { DraftCountField } from "./draft-count-field.tsx";
import type { DraftExercise } from "./draft-steps.ts";
import { useEditor } from "./editor-context.ts";
import { inStep } from "./editor-state.ts";
import { GoBy } from "./go-by.tsx";
import { StepNoteField } from "./note-field.tsx";
import { RecoveryField } from "./recovery-field.tsx";
import { mostSets } from "./routine-room.ts";
import { isOneEffort, onlyGoesBy } from "./set-aim.ts";
import { changeSharedRecovery, resize } from "./set-operations.ts";
import { SharedEstimate, SharedTargets } from "./shared-targets.tsx";
import { AimSelect } from "./target-fields.tsx";
import { setsEntry } from "./target-entry.ts";
import { isNoteShown } from "./step-notes.ts";
import { recoveryNoteField, setsField } from "./unusable-text.ts";

/**
 * Sets that are all the same, edited together: how many, what each aims at, and the recovery.
 * One effort has only its targets, each under its label.
 */
export function SharedSets({ step }: { step: DraftExercise }) {
  const say = useTrainingText();
  const editor = useEditor();
  const [first] = step.sets;
  if (first === undefined) return null;
  const count = step.sets.length;
  const isEffort = isOneEffort(step);
  const between = recoveryBetweenSets(step);
  const recovery = between === "varies" ? null : between;
  const recoveryNote = recoveryNoteField(first.id);
  return (
    <GoBy step={step}>
      <FieldLine isLabelled={isEffort}>
        {!isEffort && (
          <>
            <DraftCountField
              name={setsField(step)}
              label={{ key: "modules.training.routines.sets" } satisfies TrainingText}
              unit={say({ key: "modules.training.routines.editor.sets", values: { count } })}
              count={count}
              read={setsEntry.read}
              most={mostSets(editor.draft, step)}
              change={(wanted) =>
                inStep(step.id, (current) => resize(current, wanted, editor.nextId))
              }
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
      </FieldLine>
      <SharedEstimate step={step} set={first} tone="muted" />
      {count > 1 && (
        <RecoveryField
          step={step}
          setId={first.id}
          recovery={recovery}
          onRecovery={changeSharedRecovery}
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
      {count > 1 && isNoteShown(editor, recoveryNote, recovery?.note) && (
        <StepNoteField
          name={recoveryNote}
          label={{ key: "modules.training.routines.editor.recoveryNote" }}
          note={recovery?.note ?? null}
          onChange={(note) =>
            editor.change(inStep(step.id, (current) => changeSharedRecovery(current, { note })))
          }
        />
      )}
    </GoBy>
  );
}
