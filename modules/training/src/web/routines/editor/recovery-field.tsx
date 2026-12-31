import { type FormFieldProps, TimeKind } from "@wellkin/core/web";
import type { Recovery } from "../../../routine/routine-document.ts";
import type { TrainingText } from "../../training-text.ts";
import type { DraftExercise } from "./draft-steps.ts";
import { DraftTimeField } from "./draft-time-field.tsx";
import { inStep } from "./editor-state.ts";
import type { RecoveryChange } from "./set-operations.ts";
import { recoveryField } from "./unusable-text.ts";

/** How long the recovery after a set, or between them all, is. */
export function RecoveryField({
  step,
  setId,
  recovery,
  onRecovery,
  label,
  ...field
}: {
  step: DraftExercise;
  /** The set it follows; the first where one recovery stands for all. */
  setId: string;
  recovery: Recovery | null;
  onRecovery: (step: DraftExercise, change: RecoveryChange) => DraftExercise;
  label: TrainingText;
} & Pick<FormFieldProps, "look" | "labelHidden" | "className">) {
  return (
    <DraftTimeField
      {...field}
      name={recoveryField(setId)}
      // One recovery between the sets is the step's own, so a rule it breaks names the step.
      brokenAs={recoveryField(step.id)}
      label={label}
      kind={TimeKind.Recovery}
      time={recovery?.time}
      change={(time) => inStep(step.id, (current) => onRecovery(current, { time }))}
    />
  );
}
