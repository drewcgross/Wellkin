import { Button, Dialog, useText } from "@wellkin/core/web";
import { useState } from "react";
import { StepKind } from "../../../routine/routine-document.ts";
import { useTrainingText } from "../../training-text.ts";
import type { DraftStep } from "./draft-steps.ts";
import { useEditor } from "./editor-context.ts";
import {
  lostInSeries,
  moveIntoSeries,
  type SeriesChoice,
  seriesToJoin,
  startsSeries,
} from "./series-operations.ts";
import { seriesIn } from "./step-places.ts";
import { useStepName } from "./use-place-text.ts";

const NEW = "new";

/** Asks which series a step moves into, or a new one, and moves it there. */
export function MoveIntoDialog({ step, onClose }: { step: DraftStep; onClose: () => void }) {
  const say = useTrainingText();
  const text = useText();
  const editor = useEditor();
  const stepName = useStepName();
  const { draft } = editor;
  const name = editor.nameOf(step);
  const canStart = startsSeries(step);
  const options = [
    ...seriesToJoin(draft, step.id).map((series) => ({
      id: series.id,
      title: stepName(draft, series),
      about:
        series.steps
          .filter((member) => member.kind === StepKind.Exercise)
          .map((member) => editor.nameOf(member))
          .join(", ") || say({ key: "modules.training.routines.editor.moveInto.noExercises" }),
    })),
    ...(canStart
      ? [
          {
            id: NEW,
            title: say({ key: "modules.training.routines.editor.moveInto.new" }),
            about: say({
              key: "modules.training.routines.editor.moveInto.new.about",
              values: { name },
            }),
          },
        ]
      : []),
  ];
  const [chosen, setChosen] = useState(options[0]?.id ?? NEW);
  const lost = lostInSeries(draft, step, {
    kind: chosen === NEW ? "new" : "existing",
    id: chosen,
  });
  const move = () => {
    const to: SeriesChoice =
      chosen === NEW ? { kind: "new", id: editor.nextId() } : { kind: "existing", id: chosen };
    // Named as it reads once the step is in it.
    const after = moveIntoSeries(draft, step.id, to);
    const series = seriesIn(after).find(({ id }) => id === to.id);
    if (series === undefined) return;
    editor.changeUndoably((current) => moveIntoSeries(current, step.id, to), {
      done: {
        key: "modules.training.routines.editor.done.movedInto",
        values: { name, place: stepName(after, series) },
      },
      stepId: step.id,
    });
    onClose();
    editor.focusNext(step.id);
  };
  return (
    <Dialog
      title={say({ key: "modules.training.routines.editor.moveInto.title", values: { name } })}
      onClose={onClose}
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="text-text-muted pb-2">
          {say({
            key: canStart
              ? "modules.training.routines.editor.moveInto.about"
              : "modules.training.routines.editor.moveInto.aboutBetween",
            values: { name },
          })}
        </legend>
        {options.map(({ id, title, about }) => (
          <label
            key={id}
            className={`flex items-start gap-3 rounded-lg border p-3 ${chosen === id ? "border-primary bg-accent-surface" : "border-border"}`}
          >
            <input
              type="radio"
              name={`${step.id}.into`}
              checked={chosen === id}
              onChange={() => setChosen(id)}
              className="accent-primary mt-0.75 size-4.5 shrink-0"
            />
            <span className="flex min-w-0 flex-col [overflow-wrap:anywhere]">
              <span className="font-semibold">{title}</span>
              <span className={`text-sm ${id === NEW ? "text-text-muted" : ""}`}>{about}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {lost.warmUps + lost.sets + lost.notes > 0 && (
        <div className="text-sm">
          {lost.warmUps > 0 && (
            <p>
              {say({
                key: "modules.training.routines.editor.moveInto.warmUps",
                values: { count: lost.warmUps },
              })}
            </p>
          )}
          {lost.sets > 0 && (
            <p>
              {say({
                key: "modules.training.routines.editor.moveInto.sets",
                values: { count: lost.sets },
              })}
            </p>
          )}
          {lost.notes > 0 && (
            <p>
              {say({
                key: "modules.training.routines.editor.moveInto.notes",
                values: { count: lost.notes },
              })}
            </p>
          )}
        </div>
      )}
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          {text({ key: "core.actions.cancel" })}
        </Button>
        <Button onClick={move}>
          {say({ key: "modules.training.routines.editor.moveInto.move" })}
        </Button>
      </div>
    </Dialog>
  );
}
