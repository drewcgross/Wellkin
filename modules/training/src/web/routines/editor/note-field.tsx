import { TextAreaField } from "@wellkin/core/web";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { isTooLong } from "./draft-readiness.ts";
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
