import { AddAction, FieldLook, Select, TextAreaField } from "@wellkin/core/web";
import { useId, useState } from "react";
import { RoutineLevel } from "../../../routine/routine-document.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { GROUP_DESCRIPTION, GROUP_NAME } from "./group-field.ts";
import type { GroupEditorState } from "./use-group-editor.ts";

const isLevel = (value: string): value is RoutineLevel =>
  Object.values<string>(RoutineLevel).includes(value);
const LONGEST_LEVEL = 13;

// The box holds 1px for the thicker line of focus or an error, so nothing below it moves.
const NAME_BOX =
  "[&_textarea]:-mt-1 [&_textarea]:px-0 [&_textarea]:pt-1 [&_textarea]:pb-[9px] [&_textarea:focus]:pb-2 [&_textarea[aria-invalid=true]]:pb-2";
const NAME_TYPE =
  "[&_textarea]:font-heading [&_textarea]:text-text-strong [&_textarea]:text-4xl/[1.2] [&_textarea]:font-bold @max-[600px]:[&_textarea]:text-3xl/[1.2]";

/** The group's own fields, over its routines: its name and level, and what it is for. */
export function GroupFields({
  editor: { draft, change, errors, focusNext },
}: {
  editor: Pick<GroupEditorState, "draft" | "change" | "errors" | "focusNext">;
}) {
  const say = useTrainingText();
  const id = useId();
  // Emptied again, the description's field stays to be written in.
  const [isDescribing, setDescribing] = useState(false);
  const describe = (description: string) => {
    setDescribing(true);
    change({ description });
  };
  return (
    <>
      <div
        className={`grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-8 gap-y-4 @max-[600px]:grid-cols-1 @max-[600px]:pb-0 ${errors.name ? "" : "pb-1"}`}
      >
        <TextAreaField
          name={GROUP_NAME}
          label={{ key: "modules.training.administration.groups.name" } satisfies TrainingText}
          look={FieldLook.Inline}
          rows={1}
          placeholder={say({ key: "modules.training.administration.groups.name.placeholder" })}
          value={draft.name}
          // The name wraps on screen but is one line.
          onKeyDown={(event) => {
            if (event.key === "Enter") event.preventDefault();
          }}
          onChange={({ target }) => change({ name: target.value.replaceAll("\n", " ") })}
          error={errors.name}
          className={`min-w-0 ${NAME_BOX} ${NAME_TYPE}`}
        />
        <div className={`flex items-center gap-3 @max-[600px]:pb-0 ${errors.name ? "pb-6" : ""}`}>
          <label htmlFor={`${id}-level`} className="font-semibold">
            {say({ key: "modules.training.routines.editor.level" })}
          </label>
          <Select
            id={`${id}-level`}
            look={FieldLook.Inline}
            chars={LONGEST_LEVEL}
            value={draft.level ?? ""}
            onChange={({ target }) =>
              change({ level: isLevel(target.value) ? target.value : null })
            }
          >
            <option value="">{say({ key: "modules.training.routines.editor.level.none" })}</option>
            {Object.values(RoutineLevel).map((value) => (
              <option key={value} value={value}>
                {say({ key: `modules.training.routines.level.${value}` })}
              </option>
            ))}
          </Select>
        </div>
      </div>
      {draft.description !== "" || isDescribing ? (
        <TextAreaField
          name={GROUP_DESCRIPTION}
          label={{ key: "modules.training.routines.editor.description" } satisfies TrainingText}
          rows={1}
          value={draft.description}
          onChange={({ target }) => describe(target.value)}
          error={errors.description}
        />
      ) : (
        <div>
          <AddAction
            label={
              { key: "modules.training.routines.editor.addDescription" } satisfies TrainingText
            }
            onClick={() => {
              setDescribing(true);
              focusNext(GROUP_DESCRIPTION);
            }}
          />
        </div>
      )}
    </>
  );
}
