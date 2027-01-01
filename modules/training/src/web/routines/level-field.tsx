import { FieldLook, Select } from "@wellkin/core/web";
import { useId } from "react";
import { RoutineLevel } from "../../routine/routine-document.ts";
import { useTrainingText } from "../training-text.ts";

const isLevel = (value: string): value is RoutineLevel =>
  Object.values<string>(RoutineLevel).includes(value);
const LONGEST_LEVEL = 13;

/** The experience level a routine's or a group's author chooses; null is none. */
export function LevelField({
  level,
  onChange,
}: {
  level: RoutineLevel | null;
  onChange: (level: RoutineLevel | null) => void;
}) {
  const say = useTrainingText();
  const id = useId();
  return (
    <div className="flex items-center gap-3">
      <label htmlFor={id} className="font-semibold">
        {say({ key: "modules.training.routines.editor.level" })}
      </label>
      <Select
        id={id}
        look={FieldLook.Inline}
        chars={LONGEST_LEVEL}
        value={level ?? ""}
        onChange={({ target }) => onChange(isLevel(target.value) ? target.value : null)}
      >
        <option value="">{say({ key: "modules.training.routines.editor.level.none" })}</option>
        {Object.values(RoutineLevel).map((value) => (
          <option key={value} value={value}>
            {say({ key: `modules.training.routines.level.${value}` })}
          </option>
        ))}
      </Select>
    </div>
  );
}
