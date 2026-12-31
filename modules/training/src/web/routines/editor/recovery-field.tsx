import { type FormFieldProps, TimeField, TimeKind } from "@wellkin/core/web";
import type { Recovery } from "../../../routine/routine-document.ts";
import type { TrainingText } from "../../training-text.ts";
import type { DraftExercise } from "./draft-steps.ts";
import { useEditor } from "./editor-context.ts";
import { inStep } from "./editor-state.ts";
import type { RecoveryChange } from "./set-operations.ts";
import { LONGEST_HOURS, tooLongATime } from "./target-fields.tsx";
import { timeTargetOf, timeValueOf } from "./target-entry.ts";
import { keepText, recoveryField } from "./unusable-text.ts";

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
  const editor = useEditor();
  const name = recoveryField(setId);
  // One recovery between the sets is the step's own, so a rule it breaks names the step.
  const isBroken = editor.broken.has(name) || editor.broken.has(recoveryField(step.id));
  return (
    <TimeField
      {...field}
      key={`${editor.generation}`}
      name={name}
      label={label}
      kind={TimeKind.Recovery}
      value={timeValueOf(recovery?.time)}
      onChange={(time) =>
        editor.change((draft) =>
          keepText(
            inStep(step.id, (current) => onRecovery(current, { time: timeTargetOf(time) }))(draft),
            name,
            null,
          ),
        )
      }
      defaultInvalidText={editor.draft.unusable[name]}
      onInvalidChange={(text) => editor.change((draft) => keepText(draft, name, text))}
      error={isBroken ? tooLongATime(LONGEST_HOURS) : undefined}
    />
  );
}
