import { AddAction } from "@wellkin/core/web";
import { useId, useState } from "react";
import { SETS_MAX, SetKind } from "../../../routine/routine-document.ts";
import { numberedSets } from "../../../routine/set-summary.ts";
import { type TrainingText, useTrainingText } from "../../training-text.ts";
import type { DraftExercise } from "./draft-steps.ts";
import { useEditor } from "./editor-context.ts";
import { inStep } from "./editor-state.ts";
import { FullNote } from "./full-note.tsx";
import { roomIn } from "./routine-room.ts";
import { onlyGoesBy } from "./set-aim.ts";
import { SetList } from "./set-list.tsx";
import { addSet } from "./set-operations.ts";
import { useSetRows } from "./set-rows.ts";
import { SetTable } from "./set-table.tsx";
import { setName } from "./set-text.ts";

const ADD = {
  [SetKind.Working]: { key: "modules.training.routines.editor.addSet" },
  [SetKind.WarmUp]: { key: "modules.training.routines.editor.addWarmUpSet" },
} as const satisfies Record<SetKind, TrainingText>;

/** An open step's sets, each edited on its own, and the ways to add one. */
export function OwnSets({ step, onAddNote }: { step: DraftExercise; onAddNote?: () => void }) {
  const say = useTrainingText();
  const editor = useEditor();
  // Notes show until the user closes them; a set without one, once they ask to write it.
  const [notes, setNotes] = useState<Readonly<Record<string, boolean>>>({});
  const openNotes = new Set(
    step.sets.filter(({ id, note }) => notes[id] ?? note !== null).map(({ id }) => id),
  );
  const sets = useSetRows(step, openNotes, (setId, open) =>
    setNotes((was) => ({ ...was, [setId]: open })),
  );
  const add = (kind: SetKind) => {
    const number = numberedSets(step).filter(({ set }) => set.kind === kind).length + 1;
    editor.changeUndoably(
      inStep(step.id, (current) => addSet(current, kind, editor.nextId)),
      {
        done: {
          key: "modules.training.routines.editor.done.added",
          values: { name: say(setName({ kind, number })) },
        },
      },
    );
  };
  const goesBy = onlyGoesBy(step.meaning.performanceFields);
  const kinds = goesBy ? [SetKind.Working] : [SetKind.Working, SetKind.WarmUp];
  const fullId = useId();
  const isFull = step.sets.length < SETS_MAX && roomIn(editor.draft).sets === 0;
  const Sets = editor.width === "wide" ? SetTable : SetList;
  return (
    <>
      <Sets step={step} sets={sets} />
      <div className="flex flex-wrap gap-x-6">
        {step.sets.length < SETS_MAX &&
          kinds.map((kind) => (
            <AddAction
              key={kind}
              label={ADD[kind]}
              disabled={isFull}
              aria-describedby={isFull ? fullId : undefined}
              onClick={() => add(kind)}
            />
          ))}
        {onAddNote && (
          <AddAction
            label={{ key: "modules.training.routines.editor.addNote" } satisfies TrainingText}
            onClick={onAddNote}
          />
        )}
      </div>
      {isFull && <FullNote id={fullId} of="sets" className="text-text-muted text-sm" />}
    </>
  );
}
