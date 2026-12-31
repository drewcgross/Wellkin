import { type FormFieldProps, UnitPosition } from "@wellkin/core/web";
import { useState } from "react";
import type { TrainingText } from "../../training-text.ts";
import { DraftField } from "./draft-field.tsx";
import { useEditor } from "./editor-context.ts";
import { HELD_MAX } from "./routine-room.ts";
import type { RoutineDraft } from "./routine-draft.ts";
import type { Entry } from "./target-entry.ts";
import { keepText } from "./unusable-text.ts";

/** How many of something the draft has, named by its unit, which is after it: "3 sets". */
export function DraftCountField({
  name,
  count,
  read,
  most,
  change,
  undoneAs,
  ...field
}: {
  /** The field's place in the draft, which keeps what can't be used of it. */
  name: string;
  count: number;
  read: (typed: string) => Entry<number>;
  /** The most the routine has room for: a larger number becomes this one, and the field says so. */
  most: number;
  change: (count: number) => (draft: RoutineDraft) => RoutineDraft;
  /** What a change that drops something says beside its Undo; null for one that drops nothing. */
  undoneAs?: (
    count: number,
    change: (draft: RoutineDraft) => RoutineDraft,
  ) => { done: TrainingText; stepId: string } | null;
} & Pick<FormFieldProps, "label" | "look" | "className" | "unit">) {
  const editor = useEditor();
  const [isCut, setCut] = useState(false);
  return (
    <DraftField
      {...field}
      name={name}
      labelHidden
      unitPosition={UnitPosition.Outside}
      unitInLabel={false}
      chars="value"
      inputMode="numeric"
      shown={String(count)}
      invalidText={editor.draft.unusable[name]}
      read={read}
      hint={
        isCut && count === most
          ? ({
              key: "modules.training.routines.editor.cutToRoom",
              values: { all: String(HELD_MAX.sets), max: String(most) },
            } satisfies TrainingText)
          : undefined
      }
      onValue={(typed) => {
        const value = Math.min(typed, most);
        setCut(typed > most);
        const next = (draft: RoutineDraft) => change(value)(keepText(draft, name, null));
        const undoable = undoneAs?.(value, next) ?? null;
        if (undoable === null) editor.change(next);
        else editor.changeUndoably(next, undoable);
      }}
      onUnusable={(typed) => editor.change((draft) => keepText(draft, name, typed))}
    />
  );
}
