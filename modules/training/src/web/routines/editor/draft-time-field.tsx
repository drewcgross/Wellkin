import { TimeField, type TimeFieldProps } from "@wellkin/core/web";
import { TIME_LIMITS } from "../../../routine/routine-rules.ts";
import type { TimeTarget } from "../../../routine/targets.ts";
import { HOUR_MS } from "../../../vocabulary/performance-fields.ts";
import type { TrainingText } from "../../training-text.ts";
import { useEditor } from "./editor-context.ts";
import type { RoutineDraft } from "./routine-draft.ts";
import { timeTargetOf, timeValueOf } from "./target-entry.ts";
import { keepText } from "./unusable-text.ts";

/** Says the longest a time may be. */
const tooLongATime = (longestMs: number): TrainingText => ({
  key: "modules.training.routines.editor.invalid.time",
  values: { max: String(longestMs / HOUR_MS) },
});

/** A time in the draft. Text that isn't one is kept in the draft too, until a time replaces it. */
export function DraftTimeField({
  name,
  brokenAs = name,
  longestMs = TIME_LIMITS.max,
  time,
  change,
  onEdited,
  ...field
}: {
  /** The field's place in the draft, which keeps what can't be used of it. */
  name: string;
  /** Another place a rule this breaks can be named by. */
  brokenAs?: string;
  longestMs?: number;
  time: Parameters<typeof timeValueOf>[0];
  change: (time: TimeTarget | null) => (draft: RoutineDraft) => RoutineDraft;
  /** When the user changes it, to a time or to text that isn't one. */
  onEdited?: () => void;
} & Pick<
  TimeFieldProps,
  "kind" | "label" | "labelHidden" | "look" | "className" | "steps" | "unitPosition"
>) {
  const editor = useEditor();
  const isBroken = editor.broken.has(name) || editor.broken.has(brokenAs);
  return (
    <TimeField
      {...field}
      // Once the draft is replaced, as by Undo, the field starts again from it.
      key={`${editor.generation}`}
      name={name}
      value={timeValueOf(time)}
      onChange={(value) => {
        onEdited?.();
        editor.change((draft) => keepText(change(timeTargetOf(value))(draft), name, null));
      }}
      defaultInvalidText={editor.draft.unusable[name]}
      onInvalidChange={(text) => {
        onEdited?.();
        editor.change((draft) => keepText(draft, name, text));
      }}
      error={isBroken ? tooLongATime(longestMs) : undefined}
    />
  );
}
