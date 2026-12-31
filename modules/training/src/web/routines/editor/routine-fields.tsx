import { AddAction, Breadcrumb, FieldLook, Select, TextAreaField } from "@wellkin/core/web";
import { useId, useState } from "react";
import {
  LONG_NOTE_MAX,
  ROUTINE_DESCRIPTION_MAX,
  ROUTINE_NAME_MAX,
  RoutineLevel,
} from "../../../routine/routine-document.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { isTooLong } from "../too-long.ts";
import { useEditor } from "./editor-context.ts";
import { ROUTINE_NAME } from "../field-anchor.ts";
import { useRoutineScope } from "../routine-scope.tsx";
import { NoteField } from "./note-field.tsx";
import { tooLong } from "./target-entry.ts";

const isLevel = (value: string): value is RoutineLevel =>
  Object.values<string>(RoutineLevel).includes(value);

const NAME_SIZE = {
  wide: "[&_textarea]:text-4xl/[1.2]",
  narrow: "[&_textarea]:text-3xl/[1.2]",
  tight: "[&_textarea]:text-2xl/[1.2]",
} as const;
const LONGEST_LEVEL = 13;

const TEXTS = {
  description: {
    max: ROUTINE_DESCRIPTION_MAX,
    add: { key: "modules.training.routines.editor.addDescription" },
    label: { key: "modules.training.routines.editor.description" },
    hint: undefined,
  },
  note: {
    max: LONG_NOTE_MAX,
    add: { key: "modules.training.routines.editor.addNote" },
    label: { key: "modules.training.routines.editor.note" },
    hint: { key: "modules.training.routines.editor.note.hint" },
  },
} as const satisfies Record<
  string,
  { max: number; add: TrainingText; label: TrainingText; hint: TrainingText | undefined }
>;
const OWN_TEXTS = ["description", "note"] as const;

/** The routine's own fields, over its steps: its name and level, its description and note. */
export function RoutineFields({
  saved,
  isNameAsked,
}: {
  /** The routine as last saved; null for a new one. */
  saved: { id: string; name: string } | null;
  /** Whether an empty name is an error: not on a new routine until the user tries to save it. */
  isNameAsked: boolean;
}) {
  const say = useTrainingText();
  const id = useId();
  const scope = useRoutineScope();
  const { draft, change, width, focusNext } = useEditor();
  // The texts opened to write; emptied again, one stays open.
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const keepOpen = (text: string) => setOpened((was) => new Set([...was, text]));
  const isWide = width === "wide";
  const shown = OWN_TEXTS.filter((text) => draft[text] !== "" || opened.has(text));
  const { name } = draft;
  const nameError: TrainingText | undefined = isTooLong(name, ROUTINE_NAME_MAX)
    ? tooLong(ROUTINE_NAME_MAX)
    : isNameAsked && name.trim() === ""
      ? { key: "modules.training.routines.editor.name.missing" }
      : undefined;
  const nameField = (
    <TextAreaField
      name={ROUTINE_NAME}
      label={{ key: "modules.training.routines.editor.name" } satisfies TrainingText}
      labelHidden
      look={FieldLook.Inline}
      rows={1}
      placeholder={say({ key: "modules.training.routines.editor.name.placeholder" })}
      value={name}
      // The name wraps on screen but is one line.
      onKeyDown={(event) => {
        if (event.key === "Enter") event.preventDefault();
      }}
      onChange={({ target }) =>
        change((was) => ({ ...was, name: target.value.replaceAll("\n", " ") }))
      }
      error={nameError}
      className={`[&_textarea]:font-heading [&_textarea]:text-text-strong min-w-0 [&_textarea]:px-0 [&_textarea]:pt-1 [&_textarea]:font-bold ${NAME_SIZE[width]}`}
    />
  );
  const level = (
    <div className="flex items-center gap-3">
      <label htmlFor={`${id}-level`} className="font-semibold">
        {say({ key: "modules.training.routines.editor.level" })}
      </label>
      <Select
        id={`${id}-level`}
        look={FieldLook.Inline}
        chars={LONGEST_LEVEL}
        value={draft.level ?? ""}
        onChange={({ target }) =>
          change((was) => ({ ...was, level: isLevel(target.value) ? target.value : null }))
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
  );
  const addText = (text: (typeof OWN_TEXTS)[number]) => (
    <AddAction
      key={text}
      label={TEXTS[text].add}
      onClick={() => {
        keepOpen(text);
        focusNext(text);
      }}
    />
  );
  return (
    <div className={`flex flex-col ${isWide ? "gap-4" : "gap-2"}`}>
      <Breadcrumb
        label={{ key: "modules.training.routines.editor.breadcrumb" } satisfies TrainingText}
        trail={[
          saved === null
            ? {
                to: scope.listPath,
                name: say({
                  key: scope.system
                    ? "modules.training.administration.title"
                    : "modules.training.name",
                }),
              }
            : { to: scope.routinePath(saved.id), name: saved.name },
        ]}
        current={say({
          key:
            saved === null ? "modules.training.routines.new" : "modules.training.routines.editor",
        })}
      />
      {isWide ? (
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-8">
          {nameField}
          <div className="pb-1">{level}</div>
        </div>
      ) : (
        nameField
      )}
      {(!isWide || shown.length === 0) && (
        <div className={`flex flex-wrap items-center ${isWide ? "gap-6" : "gap-x-4"}`}>
          {!isWide && level}
          {shown.length === 0 && OWN_TEXTS.map(addText)}
        </div>
      )}
      {/* Once either is there, each has its own place, to write or to add. */}
      {shown.length > 0 &&
        OWN_TEXTS.map((text) =>
          shown.includes(text) ? (
            <NoteField
              key={text}
              name={text}
              label={TEXTS[text].label}
              hint={TEXTS[text].hint}
              value={draft[text]}
              max={TEXTS[text].max}
              onChange={(value) => {
                keepOpen(text);
                change((was) => ({ ...was, [text]: value }));
              }}
            />
          ) : (
            <div key={text}>{addText(text)}</div>
          ),
        )}
    </div>
  );
}
