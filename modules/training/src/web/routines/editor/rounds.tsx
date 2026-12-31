import { Button } from "@wellkin/core/web";
import { useLayoutEffect, useRef, useState } from "react";
import { useTrainingText } from "../../training-text.ts";
import type { DraftExercise } from "./draft-steps.ts";
import { type Editor, useEditor } from "./editor-context.ts";
import { SetList } from "./set-list.tsx";
import { useSetRows } from "./set-rows.ts";
import { SetTable } from "./set-table.tsx";
import { shownFields } from "./target-fields.tsx";
import { targetFieldName } from "./unusable-text.ts";

/** The button that opens the rounds of the exercise `id`. */
export const editRoundsField = (id: string) => `${id}.editRounds`;

/** Opens the rounds of `step`, an exercise in a series, to edit one by one. */
export function editRounds(editor: Editor, step: DraftExercise) {
  editor.setOpen(step.id, true);
  const [first] = step.sets;
  const [field] = first ? shownFields(editor, step, first) : [];
  editor.focusNext(first && field ? targetFieldName(first.id, field) : step.id);
}

/** The least width, in pixels, a table of rounds with the most columns takes, or a line of fields. */
const ROOM = 520;

/**
 * Whether the element `ref` holds, a step of a series, has room for a table of its rounds or for
 * its fields beside its name: beside its rounds and recovery, a series is
 * narrow. Asked before the rounds open, so focus moves to a field that stays.
 */
export function useRoomInSeries<Shown extends HTMLElement>() {
  const ref = useRef<Shown>(null);
  const [hasRoom, setRoom] = useState(false);
  useLayoutEffect(() => {
    const element = ref.current;
    if (element === null) return undefined;
    const measure = () => setRoom(element.getBoundingClientRect().width >= ROOM);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, hasRoom };
}

const noNotes: ReadonlySet<string> = new Set();
const noToggle = () => {};

/** The rounds of an exercise in a series, each with its own targets, until Done closes them. */
export function Rounds({ step, hasRoom }: { step: DraftExercise; hasRoom: boolean }) {
  const say = useTrainingText();
  const editor = useEditor();
  // A round has no note of its own.
  const sets = useSetRows(step, noNotes, noToggle);
  const Sets = hasRoom ? SetTable : SetList;
  return (
    <div className="flex flex-col gap-2">
      <Sets step={step} sets={sets} />
      <Button
        variant="link"
        className="self-start"
        onClick={() => {
          editor.setOpen(step.id, false);
          // The button goes, so focus moves to what opens the rounds again, or to the exercise.
          editor.focusNext(editRoundsField(step.id));
        }}
      >
        {say({ key: "modules.training.routines.editor.finished" })}
      </Button>
    </div>
  );
}
