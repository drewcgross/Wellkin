import { type FormFieldProps, UnitPosition } from "@wellkin/core/web";
import { DraftField } from "./draft-field.tsx";
import { useEditor } from "./editor-context.ts";
import type { RoutineDraft } from "./routine-draft.ts";
import type { Entry } from "./target-entry.ts";
import { keepText } from "./unusable-text.ts";

/** How many of something the draft has, named by its unit, which is after it: "3 sets". */
export function DraftCountField({
  name,
  count,
  read,
  change,
  ...field
}: {
  /** The field's place in the draft, which keeps what can't be used of it. */
  name: string;
  count: number;
  read: (typed: string) => Entry<number>;
  change: (count: number) => (draft: RoutineDraft) => RoutineDraft;
} & Pick<FormFieldProps, "label" | "look" | "className" | "unit">) {
  const editor = useEditor();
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
      onValue={(value) => editor.change((draft) => keepText(change(value)(draft), name, null))}
      onUnusable={(typed) => editor.change((draft) => keepText(draft, name, typed))}
    />
  );
}
