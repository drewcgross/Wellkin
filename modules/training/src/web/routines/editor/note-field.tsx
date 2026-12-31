import { TextAreaField } from "@wellkin/core/web";
import { NOTE_MAX } from "../../../routine/routine-document.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { isTooLong } from "./draft-readiness.ts";
import { useEditor } from "./editor-context.ts";
import { tooLong } from "./target-entry.ts";

/** A longer text of the routine's, which grows with what is written. */
export function NoteField({
  name,
  label,
  labelHidden,
  hint,
  value,
  max,
  onChange,
}: {
  name: string;
  label: TrainingText;
  /** Where what it stands under already names it. */
  labelHidden?: boolean | undefined;
  hint?: TrainingText | undefined;
  value: string;
  max: number;
  onChange: (value: string) => void;
}) {
  const say = useTrainingText();
  return (
    <TextAreaField
      name={name}
      label={label}
      labelHidden={labelHidden}
      hint={hint}
      className="[&_label]:text-sm"
      rows={1}
      placeholder={say({ key: "modules.training.routines.editor.writeNote" })}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      error={isTooLong(value, max) ? tooLong(max) : undefined}
    />
  );
}

/** The note on a step or a recovery, which emptied is none; its field stays to be written again. */
export function StepNoteField({
  name,
  label,
  labelHidden,
  note,
  onChange,
}: {
  name: string;
  label: TrainingText;
  labelHidden?: boolean;
  note: string | null;
  onChange: (note: string | null) => void;
}) {
  const { openNote } = useEditor();
  return (
    <NoteField
      name={name}
      label={label}
      labelHidden={labelHidden}
      value={note ?? ""}
      max={NOTE_MAX}
      onChange={(text) => {
        openNote(name);
        onChange(text === "" ? null : text);
      }}
    />
  );
}
