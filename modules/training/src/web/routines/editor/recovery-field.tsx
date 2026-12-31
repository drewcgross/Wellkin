import { type FormFieldProps, TimeField, TimeKind } from "@wellkin/core/web";
import type { Recovery } from "../../../routine/routine-document.ts";
import type { TimeTarget } from "../../../routine/targets.ts";
import type { TrainingText } from "../../training-text.ts";
import { StepNote } from "../step-parts.tsx";
import type { DraftExercise } from "./draft-steps.ts";
import { useEditor } from "./editor-context.ts";
import { inStep } from "./editor-state.ts";
import { tooLongATime } from "./target-fields.tsx";
import { timeTargetOf, timeValueOf } from "./target-entry.ts";
import { keepText, recoveryField } from "./unusable-text.ts";

const LONGEST_HOURS = 24;

/** The recovery after a set, or between them all; a note already on it shows as it is. */
export function RecoveryField({
  step,
  setId,
  recovery,
  onTime,
  label,
  ...field
}: {
  step: DraftExercise;
  /** The set it follows; the first where one recovery stands for all. */
  setId: string;
  recovery: Recovery | null;
  onTime: (step: DraftExercise, time: TimeTarget | null) => DraftExercise;
  label: TrainingText;
} & Pick<FormFieldProps, "look" | "labelHidden" | "className">) {
  const editor = useEditor();
  const name = recoveryField(setId);
  // One recovery between the sets is the step's own, so a rule it breaks names the step.
  const isBroken = editor.broken.has(name) || editor.broken.has(recoveryField(step.id));
  return (
    <>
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
              inStep(step.id, (current) => onTime(current, timeTargetOf(time)))(draft),
              name,
              null,
            ),
          )
        }
        defaultInvalidText={editor.draft.unusable[name]}
        onInvalidChange={(text) => editor.change((draft) => keepText(draft, name, text))}
        error={isBroken ? tooLongATime(LONGEST_HOURS) : undefined}
      />
      <StepNote note={recovery?.note ?? null} tone="muted" />
    </>
  );
}
